import { chromium } from 'playwright';
import * as path from 'path';
import * as fs from 'fs';

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 300 });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  const downloadFolder = path.join(__dirname, '..', 'downloads');
  if (!fs.existsSync(downloadFolder)) {
    fs.mkdirSync(downloadFolder, { recursive: true });
  }

  try {
    console.log('🚀 Acessando o portal de transparência...');
    await page.goto('https://eddydata.franca.sp.gov.br/transparencia/#/transparencia/portal', {
      waitUntil: 'networkidle',
      timeout: 60000,
    });

    console.log('📊 Entrando em "Despesa Prevista x Empenhada"...');
    // Clica no link conforme gravado
    const despesaLink = page.getByRole('link', { name: 'Despesa Prevista x Empenhada' }).first();
    await despesaLink.waitFor({ state: 'visible', timeout: 60000 });
    await despesaLink.click({ timeout: 30000 });

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000); // Aguarda um tempo para a página e tabela terminarem de carregar

    console.log('📸 Tirando print da tela...');
    const screenshotPath = path.join(downloadFolder, 'print_despesas.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`✓ Print salvo em: ${screenshotPath}`);

    console.log('📥 Preparando para baixar a planilha Excel...');
    // Seletor gravado pelo Playwright
    let downloadButton = page.locator('a:nth-child(3)').first();

    await downloadButton.waitFor({ state: 'visible', timeout: 30000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      downloadButton.click({ timeout: 30000 }),
    ]);

    const fileName = download.suggestedFilename() || 'export.xlsx';
    const outputPath = path.join(downloadFolder, fileName);
    await download.saveAs(outputPath);

    console.log('\nSUCESSO ABSOLUTO!');
    console.log(`✓ Planilha salva em: ${outputPath}`);
  } catch (error) {
    console.error('Ih, deu erro em algum passo:', error);
  } finally {
    console.log('Fechando o navegador...');
    await browser.close();
  }
})();
