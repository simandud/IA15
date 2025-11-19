const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const LocalStrategy = require('passport-local').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

module.exports = (passport) => {
  // JWT Strategy
  const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET
  };

  passport.use(
    new JwtStrategy(jwtOptions, async (jwt_payload, done) => {
      try {
        const user = await User.findById(jwt_payload.id).select('-password');

        if (user) {
          return done(null, user);
        }

        return done(null, false);
      } catch (error) {
        return done(error, false);
      }
    })
  );

  // Local Strategy
  passport.use(
    new LocalStrategy(
      {
        usernameField: 'email',
        passwordField: 'password'
      },
      async (email, password, done) => {
        try {
          const user = await User.findOne({ email }).select('+password');

          if (!user) {
            return done(null, false, { message: 'Invalid credentials' });
          }

          const isMatch = await user.matchPassword(password);

          if (!isMatch) {
            // Increment login attempts
            user.security.loginAttempts.count += 1;
            user.security.loginAttempts.lastAttempt = new Date();

            // Lock account after 5 failed attempts
            if (user.security.loginAttempts.count >= 5) {
              user.security.loginAttempts.lockedUntil = new Date(
                Date.now() + 15 * 60 * 1000
              ); // 15 minutes
            }

            await user.save();

            return done(null, false, { message: 'Invalid credentials' });
          }

          // Check if account is locked
          if (
            user.security.loginAttempts.lockedUntil &&
            user.security.loginAttempts.lockedUntil > new Date()
          ) {
            return done(null, false, {
              message: 'Account temporarily locked. Try again later.'
            });
          }

          // Reset login attempts on successful login
          user.security.loginAttempts.count = 0;
          user.security.loginAttempts.lockedUntil = null;
          await user.save();

          return done(null, user);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );

  // Google OAuth Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            // Check if user already exists
            let user = await User.findOne({ email: profile.emails[0].value });

            if (user) {
              return done(null, user);
            }

            // Create new user
            user = await User.create({
              username: profile.emails[0].value.split('@')[0] + '_' + Math.random().toString(36).substr(2, 4),
              email: profile.emails[0].value,
              password: Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8),
              profile: {
                firstName: profile.name.givenName,
                lastName: profile.name.familyName,
                displayName: profile.displayName,
                avatar: {
                  url: profile.photos[0]?.value || ''
                }
              },
              verified: {
                email: true // Auto-verify Google emails
              },
              status: 'active'
            });

            return done(null, user);
          } catch (error) {
            return done(error, false);
          }
        }
      )
    );
  }

  // Serialize user
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  // Deserialize user
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id).select('-password');
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });
};
