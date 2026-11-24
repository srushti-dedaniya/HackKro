import { Request, Response, NextFunction } from "express";
import { Opportunity } from "../models/opportunity.model";
import { sendSuccess, sendError } from "../utils/response";

export async function getOpportunities(req: Request, res: Response, next: NextFunction) {
  try {
    const { search, category, status, mode, page = 1, limit = 50 } = req.query;

    const query: any = {};

    if (category && category !== "all") {
      query.category = category;
    }

    if (status && status !== "all") {
      query.status = status;
    }

    if (mode && mode !== "all") {
      query.mode = mode;
    }

    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: "i" } },
        { organizer: { $regex: q, $options: "i" } },
        { tags: { $regex: q, $options: "i" } },
        { location: { $regex: q, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Number(limit) || 50);
    const skip = (pageNum - 1) * limitNum;

    const [opportunities, total] = await Promise.all([
      Opportunity.find(query).sort({ featured: -1, createdAt: -1 }).skip(skip).limit(limitNum),
      Opportunity.countDocuments(query),
    ]);

    return sendSuccess(res, {
      opportunities,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getOpportunityById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const opportunity = await Opportunity.findById(id);

    if (!opportunity) {
      return sendError(res, "Opportunity not found", 404);
    }

    return sendSuccess(res, opportunity);
  } catch (err) {
    next(err);
  }
}
