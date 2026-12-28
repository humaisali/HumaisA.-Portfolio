import mongoose from 'mongoose';
export default mongoose.model('PortfolioContent', new mongoose.Schema({
  _id: String,
  data: mongoose.Schema.Types.Mixed,
  revision: { type: Number, default: 0 },
  recentProjectsImported: Boolean,
}, { timestamps: true }));
