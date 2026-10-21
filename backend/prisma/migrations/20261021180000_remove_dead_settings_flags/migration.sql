-- Retira banderas sin efecto (tarjeta 11, D2 y D8).
-- Pagos y caja quedan bajo el modulo Ventas; passwordResetEnabled nunca controlo Auth.
ALTER TABLE "BusinessSettings" DROP COLUMN "paymentsModuleEnabled",
DROP COLUMN "passwordResetEnabled";
