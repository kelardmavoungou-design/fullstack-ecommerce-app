const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkSuperadminUsers() {
  try {
    const users = await prisma.user.findMany({
      where: { 
        role_id: 3  // superadmin role
      }
    });
    
    console.log('Superadmin users:', users.length);
    users.forEach(u => {
      console.log(`  ID: ${u.id}, Name: ${u.full_name || u.name || 'N/A'}`);
    });
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkSuperadminUsers();