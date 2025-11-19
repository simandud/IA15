const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema({
  // Basic information
  name: {
    type: String,
    required: [true, 'Please provide a category name'],
    unique: true,
    trim: true,
    maxlength: [50, 'Category name cannot exceed 50 characters']
  },

  slug: {
    type: String,
    unique: true,
    lowercase: true
  },

  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },

  // Parent category (for subcategories)
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },

  // Hierarchy level
  level: {
    type: Number,
    default: 0
  },

  // Icon and display
  icon: {
    url: String,
    publicId: String,
    emoji: String
  },

  image: {
    url: String,
    publicId: String
  },

  color: {
    type: String,
    default: '#3B82F6'
  },

  // SEO
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String]
  },

  // Statistics
  statistics: {
    totalIdeas: {
      type: Number,
      default: 0
    },
    activeIdeas: {
      type: Number,
      default: 0
    },
    soldIdeas: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    averagePrice: {
      type: Number,
      default: 0
    },
    followers: {
      type: Number,
      default: 0
    }
  },

  // Display settings
  display: {
    order: {
      type: Number,
      default: 0
    },
    featured: {
      type: Boolean,
      default: false
    },
    showOnHomepage: {
      type: Boolean,
      default: true
    },
    visible: {
      type: Boolean,
      default: true
    }
  },

  // Commission override (if different from platform default)
  commission: {
    enabled: {
      type: Boolean,
      default: false
    },
    rate: {
      type: Number,
      min: 0,
      max: 1
    }
  },

  // Attributes/filters specific to this category
  attributes: [{
    name: String,
    type: {
      type: String,
      enum: ['text', 'number', 'select', 'multiselect', 'boolean', 'range']
    },
    options: [String],
    required: Boolean,
    filterable: Boolean
  }],

  // Related tags
  relatedTags: [String],

  // Popular searches in this category
  popularSearches: [{
    query: String,
    count: {
      type: Number,
      default: 0
    }
  }],

  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active'
  },

  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
CategorySchema.index({ slug: 1 });
CategorySchema.index({ parent: 1 });
CategorySchema.index({ status: 1, 'display.order': 1 });
CategorySchema.index({ 'display.featured': 1, 'display.order': 1 });

// Virtual for subcategories
CategorySchema.virtual('subcategories', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parent'
});

// Virtual for ideas in this category
CategorySchema.virtual('ideas', {
  ref: 'Idea',
  localField: '_id',
  foreignField: 'category'
});

// Generate slug before saving
CategorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  next();
});

// Method to increment idea count
CategorySchema.methods.incrementIdeaCount = async function() {
  this.statistics.totalIdeas += 1;
  await this.save();
};

// Method to decrement idea count
CategorySchema.methods.decrementIdeaCount = async function() {
  this.statistics.totalIdeas = Math.max(0, this.statistics.totalIdeas - 1);
  await this.save();
};

// Method to update statistics
CategorySchema.methods.updateStatistics = async function() {
  const Idea = mongoose.model('Idea');

  const stats = await Idea.aggregate([
    { $match: { category: this._id } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        active: {
          $sum: {
            $cond: [{ $eq: ['$saleInfo.status', 'active'] }, 1, 0]
          }
        },
        sold: {
          $sum: {
            $cond: [{ $eq: ['$saleInfo.status', 'sold'] }, 1, 0]
          }
        },
        totalRevenue: {
          $sum: {
            $cond: [
              { $eq: ['$saleInfo.status', 'sold'] },
              '$saleInfo.finalPrice',
              0
            ]
          }
        }
      }
    }
  ]);

  if (stats.length > 0) {
    this.statistics.totalIdeas = stats[0].total;
    this.statistics.activeIdeas = stats[0].active;
    this.statistics.soldIdeas = stats[0].sold;
    this.statistics.totalRevenue = stats[0].totalRevenue;
    this.statistics.averagePrice = stats[0].sold > 0
      ? stats[0].totalRevenue / stats[0].sold
      : 0;

    await this.save();
  }
};

// Static method to get category tree
CategorySchema.statics.getCategoryTree = async function() {
  const categories = await this.find({ status: 'active' })
    .sort({ 'display.order': 1, name: 1 });

  const categoryMap = {};
  const tree = [];

  // Create map
  categories.forEach(category => {
    categoryMap[category._id] = {
      ...category.toObject(),
      children: []
    };
  });

  // Build tree
  categories.forEach(category => {
    if (category.parent) {
      if (categoryMap[category.parent]) {
        categoryMap[category.parent].children.push(categoryMap[category._id]);
      }
    } else {
      tree.push(categoryMap[category._id]);
    }
  });

  return tree;
};

module.exports = mongoose.model('Category', CategorySchema);
