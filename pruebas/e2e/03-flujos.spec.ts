import { expect, test } from '@playwright/test';
import { api, comoUsuario } from './ayudas';

test.describe.configure({ mode: 'serial' });

const COMP = 'cmp-2027-futsal-mujeres';
const ADMIN = 'admin@fedup.demo';

test('ciclo completo: sorteo y programación → registro → validación → público', async ({
  page,
  request,
  browser,
}) => {
  // Preparación por API (lo que ya cubren las pruebas de integración).
  const escuelas = ['esc-enfermeria', 'esc-derecho', 'esc-agronomia', 'esc-economia'];
  await api(request, 'PUT', `/competencias/${COMP}/participantes`, ADMIN, {
    escuelaIds: escuelas,
    motivo: 'Equipos E2E',
  });
  await api(request, 'POST', `/competencias/${COMP}/sorteo`, ADMIN, {
    numeroGrupos: 1,
    semilla: 'e2e-2027',
    motivo: 'Sorteo E2E',
  });
  const fx = (await api(request, 'GET', `/competencias/${COMP}/fixture`, ADMIN)) as {
    encuentros: { id: string; local: { nombre: string } }[];
  };
  const e = fx.encuentros[0]!;
  await api(request, 'PATCH', `/encuentros/${e.id}/programacion`, ADMIN, {
    sedeId: 'sede-a',
    inicioLima: '2027-05-12T10:00',
    duracionMin: 60,
    motivo: 'Programación E2E',
  });

  // El registrador carga el resultado en la interfaz.
  await comoUsuario(page, 'registra@fedup.demo');
  await page.goto('/admin/resultados');
  await page.getByLabel('Competencia').selectOption({ label: 'Futsal · Mujeres' });
  const tarjeta = page.getByRole('listitem').filter({ hasText: 'Enviar a validación' }).first();
  await tarjeta.getByLabel(`${e.local.nombre}, Tiempo 1`).fill('2');
  await tarjeta.getByRole('button', { name: /enviar a validación/i }).click();
  await expect(page.getByText(/pendiente de validación/i).first()).toBeVisible();

  // Otra persona lo valida (RN-032).
  const ctx = await browser.newContext();
  const val = await ctx.newPage();
  await comoUsuario(val, 'valida@fedup.demo');
  await val.goto('/admin/validacion');
  await val
    .getByRole('button', { name: /validar y publicar/i })
    .first()
    .click();
  await expect(val.getByText('No hay resultados pendientes de validación.')).toBeVisible();
  await ctx.close();

  // El público ve el partido finalizado.
  const pub = await browser.newPage();
  await pub.goto('/resultados');
  await expect(pub.getByText('Finalizado').first()).toBeVisible();
  await expect(pub.getByText('2 – 0').first()).toBeVisible();
  await pub.close();
});

test('inscripción: el delegado registra y solicita; la organización aprueba', async ({
  page,
  browser,
}) => {
  await comoUsuario(page, 'delegado@fedup.demo');
  await page.goto('/admin/deportistas');
  await page.getByLabel('Código de matrícula').fill('27199001');
  await page.getByLabel('Nombres').fill('Rosa');
  await page.getByLabel('Apellidos').fill('Cárdenas Ccori');
  await page.getByLabel('Rama').selectOption('MUJERES');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Registrar' }).click();
  const tarjeta = page.getByRole('listitem').filter({ hasText: 'Cárdenas Ccori' });
  await expect(tarjeta).toBeVisible();
  await tarjeta.getByLabel('Competencia para inscribir').selectOption({ label: 'Natación' });
  await tarjeta.getByRole('button', { name: 'Solicitar' }).click();
  await expect(tarjeta.getByText('Pendiente')).toBeVisible();

  const ctx = await browser.newContext();
  const org = await ctx.newPage();
  await comoUsuario(org, ADMIN);
  await org.goto('/admin/inscripciones');
  await org
    .getByRole('listitem')
    .filter({ hasText: 'Cárdenas Ccori' })
    .getByRole('button', { name: 'Aprobar' })
    .click();
  await expect(org.getByText('No hay inscripciones pendientes.')).toBeVisible();
  await ctx.close();

  await page.reload();
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Cárdenas Ccori' }).getByText('Aprobada'),
  ).toBeVisible();
});

test('reportes: descarga de PDF y Word', async ({ page }) => {
  await comoUsuario(page, ADMIN);
  await page.goto('/admin/reportes');
  const medallero = page.getByRole('listitem').filter({ hasText: '16. Medallero' });
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    medallero.getByRole('button', { name: 'PDF' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toMatch(/^REP-\d{8}-[a-z0-9]{6}-medallero\.pdf$/);
  const general = page.getByRole('listitem').filter({ hasText: '1. Programación general' });
  const [docx] = await Promise.all([
    page.waitForEvent('download'),
    general.getByRole('button', { name: 'Word' }).click(),
  ]);
  expect(docx.suggestedFilename()).toMatch(/\.docx$/);
});

test('correcciones: sede mal escrita (editar y eliminar) y sorteo con grupos equivocados (anular)', async ({
  page,
  request,
}) => {
  const COMP_V = 'cmp-2027-voley-varones';
  await api(request, 'PUT', `/competencias/${COMP_V}/participantes`, ADMIN, {
    escuelaIds: ['esc-enfermeria', 'esc-derecho', 'esc-agronomia', 'esc-economia'],
    motivo: 'Equipos',
  });
  await api(request, 'POST', `/competencias/${COMP_V}/sorteo`, ADMIN, {
    numeroGrupos: 2,
    semilla: 'equivocada',
    motivo: 'Sorteo con error',
  });

  await comoUsuario(page, ADMIN);
  await page.goto('/admin/programacion');
  page.on('dialog', (d) => void (d.type() === 'prompt' ? d.accept('Coliseo Central') : d.accept()));

  // Sede: alta con error, corrección y eliminación.
  await page.getByText(/^Sedes \(\d+\)$/).click();
  await page.getByLabel('Nombre de la sede').fill('Colisio Centrl');
  await page.getByRole('button', { name: 'Agregar sede' }).click();
  await page.getByRole('button', { name: 'Editar Colisio Centrl' }).click();
  await expect(page.getByRole('button', { name: 'Editar Coliseo Central' })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar Coliseo Central' }).click();
  await expect(page.getByRole('button', { name: 'Eliminar Coliseo Central' })).toBeHidden();

  // Sorteo: anular y quedar listo para volver a sortear.
  await page.getByLabel('Competencia por partidos').selectOption({ label: 'Vóley · Varones' });
  await page.getByRole('button', { name: 'Anular sorteo' }).click();
  await page.getByPlaceholder(/eran 8 grupos/).fill('Eran 8 grupos, no 2');
  await page.getByRole('button', { name: 'Confirmar anulación' }).click();
  await expect(page.getByRole('button', { name: 'Anular sorteo' })).toBeHidden();
  const fx = (await api(request, 'GET', `/competencias/${COMP_V}/fixture`, ADMIN)) as {
    sorteo: unknown;
    encuentros: unknown[];
  };
  expect(fx).toMatchObject({ sorteo: null, encuentros: [] });
});
