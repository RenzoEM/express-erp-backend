// prisma/seed.ts
import 'dotenv/config';
import { PrismaClient, Rol } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  // Crear usuario administrador
  const hash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@expresserp.com' },
    update: {},
    create: {
      nombre: 'Administrador',
      email: 'admin@expresserp.com',
      passwordHash: hash,
      rol: Rol.ADMINISTRADOR,
      activo: true,
    },
  });
  console.log('✅ Admin creado:', admin.email);

  // Crear categorías de productos
  const categorias = [
    { nombre: 'Bidones', descripcion: 'Bidones de agua 20L' },
    { nombre: 'Botellas', descripcion: 'Botellas de agua' },
    { nombre: 'Pulpas', descripcion: 'Pulpas congeladas de frutas' },
    { nombre: 'Dispensadores', descripcion: 'Dispensadores de agua' },
    { nombre: 'Accesorios', descripcion: 'Accesorios varios' },
  ];

  for (const cat of categorias) {
    await prisma.categoriaProducto.create({ data: cat });
  }
  console.log('✅ Categorías creadas:', categorias.length);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
  