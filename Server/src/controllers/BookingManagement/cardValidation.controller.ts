import { Request, Response } from 'express';
import { validateCardNumber } from '../../services/cardValidation.service';

export const validateCard = async (req: Request, res: Response): Promise<Response> => {
  try {
    const result = await validateCardNumber(req.body?.cardNumber);
    return res.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Card verification is temporarily unavailable. Please try again.';
    return res.status(503).json({ success: false, message });
  }
};
