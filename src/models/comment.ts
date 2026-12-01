import mongoose from "mongoose";

const schema = new mongoose.Schema({
  review: { type: mongoose.Types.ObjectId, ref: "Review", required: true },
  body: { type: String, required: true },
  user: { type: mongoose.Types.ObjectId, ref: "User", required: true },
});

export const Comment = mongoose.model("Comment", schema);
