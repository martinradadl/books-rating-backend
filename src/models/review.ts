import mongoose from "mongoose";

const schema = new mongoose.Schema({
  book: { type: mongoose.Types.ObjectId, ref: "Book", required: true },
  body: { type: String, required: true },
  user: { type: mongoose.Types.ObjectId, ref: "User", required: true },
});

export const Review = mongoose.model("Review", schema);
