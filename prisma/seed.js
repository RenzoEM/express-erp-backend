"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const bcrypt = require("bcrypt");
const adapter = new adapter_pg_1.PrismaPg({
    connectionString: process.env.DATABASE_URL,
});
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    const hash = await bcrypt.hash('admin123', 10);
    const admin = await prisma.usuario.upsert({
        where: { email: 'admin@expresserp.com' },
        update: {},
        create: {
            nombre: 'Administrador',
            email: 'admin@expresserp.com',
            passwordHash: hash,
            rol: client_1.Rol.ADMINISTRADOR,
            activo: true,
        },
    });
    console.log('✅ Admin creado:', admin.email);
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
//# sourceMappingURL=seed.js.map