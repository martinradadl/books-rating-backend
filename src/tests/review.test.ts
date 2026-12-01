import { afterEach, describe, expect, it, vi } from "vitest";
import { initializeReqResMocks, mockedCatchError } from "./utils";
import { Review } from "../models/review";
import { add } from "../controllers/review";
import { fakeReview } from "./fake-data/review";

vi.mock("../models/review.ts");

describe("Review Controller", () => {
  describe("Add Review Controller", async () => {
    afterEach(() => {
      vi.resetAllMocks();
    });

    it("should return 500 when error is thrown adding an review", async () => {
      const { req, res } = initializeReqResMocks();

      req.body = {
        userEmail: "fakeuser@fakedomain.com",
        review: fakeReview,
      };

      vi.mocked(Review.create, true).mockImplementation(() => {
        throw mockedCatchError;
      });

      await add(req, res);

      expect(res.statusCode).toBe(500);
      expect(res._getJSONData()).toEqual({ message: mockedCatchError.message });
    });

    it("should return 409 when user already has a previous review", async () => {
      const { req, res } = initializeReqResMocks();

      req.body = {
        userEmail: "fakeuser@fakedomain.com",
        review: fakeReview,
      };

      vi.mocked(Review.findOne, true).mockResolvedValue(fakeReview);

      await add(req, res);

      expect(res.statusCode).toBe(409);
      expect(res._getJSONData()).toEqual({
        message: "You have already reviewed this book.",
      });
    });

    it("should return 200 and the created review with anonymous user", async () => {
      const { req, res } = initializeReqResMocks();
      const anonymousUserEmail = process.env.ANONYMOUS_USER_EMAIL;

      req.body = {
        userEmail: anonymousUserEmail,
        review: fakeReview,
      };

      vi.mocked(Review.create, true).mockResolvedValue(fakeReview as any);

      await add(req, res);

      expect(res.statusCode).toBe(200);
      expect(res._getJSONData()).toEqual(fakeReview);
    });

    it("should return 200 and the created review with authenticated user without previous review", async () => {
      const { req, res } = initializeReqResMocks();

      req.body = {
        userEmail: "fakeuser@fakedomain.com",
        review: fakeReview,
      };

      vi.mocked(Review.findOne, true).mockResolvedValue(null);
      vi.mocked(Review.create, true).mockResolvedValue(fakeReview as any);

      await add(req, res);

      expect(res.statusCode).toBe(200);
      expect(res._getJSONData()).toEqual(fakeReview);
    });
  });
});