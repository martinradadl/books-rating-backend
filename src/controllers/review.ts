import { Request, Response } from "express";
import * as reviewModel from "../models/review";

export const add = async (req: Request, res: Response) => {
  try {
    const anonymousUserEmail = process.env.ANONYMOUS_USER_EMAIL;
    const userEmail = req.body.userEmail;
    const bookId = req.body.review.book;
    const userId = req.body.review.user;

    if (userEmail !== anonymousUserEmail) {
      const existingReview = await reviewModel.Review.findOne({
        book: bookId,
        user: userId,
      });

      if (existingReview) {
        return res.status(409).json({
          message: "You have already reviewed this book.",
        });
      }
    }

    const newReview = await reviewModel.Review.create(req.body.review);

    return res.status(200).json(newReview);
  } catch (err: unknown) {
    if (err instanceof Error) {
      res.status(500).json({ message: err.message });
    }
  }
};

export const getById = async (req: Request, res: Response) => {
  try {
    const review = await reviewModel.Review.findById(req.params.id);
    res.status(200).json(review);
  } catch (err: unknown) {
    if (err instanceof Error) {
      res.status(500).json({ message: err.message });
    }
  }
};
