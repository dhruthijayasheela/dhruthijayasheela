import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '../controllers/productsController.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.get('/', listProducts);
router.post('/', requireAuth, requireRole('farmer'), createProduct);
router.get('/:id', getProductById);
router.put('/:id', requireAuth, requireRole('farmer'), updateProduct);
router.delete('/:id', requireAuth, requireRole('farmer'), deleteProduct);

export default router;
