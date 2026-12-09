import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth.middleware';
import { getCca, getPublicCca, sendCca, submitPublicCca, finalizePublicCca, getCustomerPayment, saveCustomerPaymentDetails } from '../controllers/BookingManagement/cca.controller';

const upload = multer({ storage: multer.memoryStorage(), limits: { files: 5, fileSize: 8 * 1024 * 1024 } });
const router = Router();

router.get('/public/:token', getPublicCca);
router.post('/public/:token/submit', upload.array('documents', 5), submitPublicCca);
router.post('/public/:token/finalize', finalizePublicCca);
router.get('/customer-payment/:token', getCustomerPayment);
router.post('/customer-payment/:token/save', saveCustomerPaymentDetails);
router.get('/booking/:id', authMiddleware, getCca);
router.post('/booking/:id/send', authMiddleware, sendCca);

export default router;
