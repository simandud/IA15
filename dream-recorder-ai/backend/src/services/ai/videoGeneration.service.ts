import Replicate from 'replicate';
import OpenAI from 'openai';
import ffmpeg from 'fluent-ffmpeg';
import { IDream } from '../../models/Dream.model';
import path from 'path';
import fs from 'fs/promises';
import axios from 'axios';

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_KEY,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface VideoGenerationOptions {
  style?: 'cinematic' | 'artistic' | 'surreal' | 'realistic' | 'animated';
  duration?: number;
  fps?: number;
  resolution?: string;
  musicGenre?: string;
}

interface VideoGenerationResult {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  videoUrl?: string;
  thumbnailUrl?: string;
  duration?: number;
  error?: string;
  prompt?: string;
  style?: string;
  model?: string;
}

export class VideoGenerationService {
  /**
   * Generate a video from dream content
   */
  static async generateDreamVideo(
    dream: IDream,
    options: VideoGenerationOptions = {}
  ): Promise<VideoGenerationResult> {
    try {
      // Step 1: Generate video prompts from dream
      const prompts = await this.generateVideoPrompts(dream, options.style);

      // Step 2: Generate scenes using AI
      const scenes = await this.generateScenes(prompts);

      // Step 3: Compile video
      const videoPath = await this.compileVideo(scenes, dream._id.toString(), options);

      // Step 4: Generate thumbnail
      const thumbnailPath = await this.generateThumbnail(videoPath, dream._id.toString());

      // Step 5: Upload to cloud storage (simulated)
      const videoUrl = await this.uploadToStorage(videoPath);
      const thumbnailUrl = await this.uploadToStorage(thumbnailPath);

      return {
        status: 'completed',
        videoUrl,
        thumbnailUrl,
        duration: options.duration || 30,
        prompt: prompts.mainPrompt,
        style: options.style || 'cinematic',
        model: 'stable-video-diffusion',
      };
    } catch (error) {
      console.error('Video generation error:', error);
      return {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Generate video prompts from dream content
   */
  private static async generateVideoPrompts(
    dream: IDream,
    style: string = 'cinematic'
  ): Promise<{ mainPrompt: string; scenePrompts: string[] }> {
    const styleDescriptions = {
      cinematic: 'cinematic, dramatic lighting, film grain, professional cinematography',
      artistic: 'artistic, painterly, impressionistic, creative composition',
      surreal: 'surreal, dreamlike, abstract, Salvador Dali inspired',
      realistic: 'photorealistic, natural lighting, detailed, lifelike',
      animated: 'animated, cartoon style, vibrant colors, stylized',
    };

    const styleDesc = styleDescriptions[style as keyof typeof styleDescriptions] || styleDescriptions.cinematic;

    const prompt = `You are a creative director. Create a detailed video scene description for the following dream.
Each scene should be vivid and visual, perfect for AI video generation.

Dream Title: ${dream.title}
Dream Description: ${dream.description}

${dream.fragments && dream.fragments.length > 0 ?
  'Dream Fragments:\n' + dream.fragments.map((f, i) => `${i + 1}. ${f.content}`).join('\n') : ''}

Style: ${style}
Emotions: ${dream.emotions?.map(e => e.emotion).join(', ') || 'none specified'}

Create:
1. A main prompt (1-2 sentences) capturing the dream's essence
2. 3-5 scene prompts (each 1 sentence) representing key moments

Each prompt should include: ${styleDesc}

Format as JSON: { "mainPrompt": "...", "scenePrompts": ["...", "...", ...] }`;

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at creating visual prompts for AI video generation.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
      });

      const prompts = JSON.parse(response.choices[0].message.content || '{}');
      return prompts;
    } catch (error) {
      console.error('Error generating prompts:', error);
      return {
        mainPrompt: `${dream.title} - ${dream.description.substring(0, 100)}...`,
        scenePrompts: [dream.description.substring(0, 200)],
      };
    }
  }

  /**
   * Generate video scenes using AI
   */
  private static async generateScenes(prompts: { mainPrompt: string; scenePrompts: string[] }) {
    const scenes: string[] = [];

    try {
      // Generate images for each scene using DALL-E
      for (const scenePrompt of prompts.scenePrompts.slice(0, 5)) {
        try {
          const response = await openai.images.generate({
            model: 'dall-e-3',
            prompt: scenePrompt,
            n: 1,
            size: '1792x1024',
            quality: 'hd',
          });

          if (response.data[0].url) {
            scenes.push(response.data[0].url);
          }
        } catch (error) {
          console.error('Error generating scene:', error);
        }
      }
    } catch (error) {
      console.error('Error in scene generation:', error);
    }

    return scenes;
  }

  /**
   * Compile video from scenes
   */
  private static async compileVideo(
    scenes: string[],
    dreamId: string,
    options: VideoGenerationOptions
  ): Promise<string> {
    const outputDir = path.join(process.cwd(), 'uploads', 'videos');
    await fs.mkdir(outputDir, { recursive: true });

    const outputPath = path.join(outputDir, `${dreamId}_${Date.now()}.mp4`);
    const tempDir = path.join(process.cwd(), 'temp', dreamId);
    await fs.mkdir(tempDir, { recursive: true });

    try {
      // Download images to temp directory
      const imagePaths: string[] = [];
      for (let i = 0; i < scenes.length; i++) {
        const imagePath = path.join(tempDir, `scene_${i}.png`);
        try {
          const response = await axios.get(scenes[i], { responseType: 'arraybuffer' });
          await fs.writeFile(imagePath, response.data);
          imagePaths.push(imagePath);
        } catch (error) {
          console.error(`Error downloading scene ${i}:`, error);
        }
      }

      // Create video from images using ffmpeg
      return new Promise((resolve, reject) => {
        const duration = options.duration || 30;
        const fps = options.fps || 30;
        const sceneDuration = duration / imagePaths.length;

        let command = ffmpeg();

        // Add each image with duration
        imagePaths.forEach(imagePath => {
          command = command.input(imagePath).inputOptions([
            `-loop 1`,
            `-t ${sceneDuration}`,
          ]);
        });

        command
          .complexFilter([
            // Create fade transitions between scenes
            ...imagePaths.map((_, i) => {
              if (i === 0) return `[0:v]fade=in:0:${fps}[v0]`;
              if (i === imagePaths.length - 1) {
                return `[${i}:v]fade=out:${fps * sceneDuration - fps}:${fps}[v${i}]`;
              }
              return `[${i}:v]fade=in:0:${fps},fade=out:${fps * sceneDuration - fps}:${fps}[v${i}]`;
            }),
            // Concatenate all videos
            imagePaths.map((_, i) => `[v${i}]`).join('') +
              `concat=n=${imagePaths.length}:v=1:a=0[outv]`,
          ])
          .outputOptions([
            '-map [outv]',
            '-c:v libx264',
            '-preset slow',
            '-crf 22',
            '-pix_fmt yuv420p',
            `-r ${fps}`,
          ])
          .output(outputPath)
          .on('end', async () => {
            // Cleanup temp files
            try {
              await fs.rm(tempDir, { recursive: true, force: true });
            } catch (error) {
              console.error('Error cleaning up temp files:', error);
            }
            resolve(outputPath);
          })
          .on('error', (error) => {
            console.error('FFmpeg error:', error);
            reject(error);
          })
          .run();
      });
    } catch (error) {
      console.error('Error compiling video:', error);
      throw error;
    }
  }

  /**
   * Generate thumbnail from video
   */
  private static async generateThumbnail(
    videoPath: string,
    dreamId: string
  ): Promise<string> {
    const outputDir = path.join(process.cwd(), 'uploads', 'thumbnails');
    await fs.mkdir(outputDir, { recursive: true });

    const thumbnailPath = path.join(outputDir, `${dreamId}_${Date.now()}.jpg`);

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({
          timestamps: ['50%'],
          filename: path.basename(thumbnailPath),
          folder: path.dirname(thumbnailPath),
          size: '1280x720',
        })
        .on('end', () => resolve(thumbnailPath))
        .on('error', reject);
    });
  }

  /**
   * Upload to cloud storage (simulated - would use AWS S3/Cloudinary in production)
   */
  private static async uploadToStorage(filePath: string): Promise<string> {
    // In production, this would upload to S3, Cloudinary, etc.
    // For now, return a local URL
    const filename = path.basename(filePath);
    const directory = path.basename(path.dirname(filePath));
    return `/uploads/${directory}/${filename}`;
  }

  /**
   * Generate background music for dream video
   */
  static async generateBackgroundMusic(
    dream: IDream,
    genre: string = 'ambient'
  ): Promise<string | null> {
    // This would integrate with a music generation API
    // For now, return null
    return null;
  }

  /**
   * Add narration to video
   */
  static async addNarration(
    videoPath: string,
    narrationText: string
  ): Promise<string> {
    // This would use text-to-speech API to generate narration
    // and combine it with the video
    return videoPath;
  }

  /**
   * Enhance video with effects
   */
  static async enhanceVideo(
    videoPath: string,
    effects: {
      colorGrading?: boolean;
      stabilization?: boolean;
      slowMotion?: boolean;
    }
  ): Promise<string> {
    // Apply various video effects using ffmpeg
    return videoPath;
  }

  /**
   * Generate video from dream using Stable Video Diffusion via Replicate
   */
  static async generateWithStableVideo(dream: IDream): Promise<string> {
    try {
      const prompts = await this.generateVideoPrompts(dream);

      const output = await replicate.run(
        'stability-ai/stable-video-diffusion:3f0457e4619daac51203dedb472816fd4af51f3149fa7a9e0b5ffcf1b8172438',
        {
          input: {
            cond_aug: 0.02,
            decoding_t: 14,
            input_image: 'https://example.com/placeholder.jpg', // Would use generated image
            video_length: 'auto',
            sizing_strategy: 'maintain_aspect_ratio',
            motion_bucket_id: 127,
            frames_per_second: 6,
          },
        }
      );

      return output as string;
    } catch (error) {
      console.error('Stable Video Diffusion error:', error);
      throw error;
    }
  }
}

export default VideoGenerationService;
