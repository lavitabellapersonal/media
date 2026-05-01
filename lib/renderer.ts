import puppeteer, { Browser } from 'puppeteer';
import { CARD_WIDTH, CARD_HEIGHT } from './types';

const LAUNCH_OPTIONS = {
  headless: true as const,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--hide-scrollbars'],
  // 允许 .env 的 PUPPETEER_EXECUTABLE_PATH 指定 Chrome；否则 puppeteer 自己找
  ...(process.env.PUPPETEER_EXECUTABLE_PATH
    ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH }
    : {}),
};

let browserPromise: Promise<Browser> | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = puppeteer.launch(LAUNCH_OPTIONS);
  }
  const browser = await browserPromise;
  if (!browser.connected) {
    // Clean up the old disconnected browser
    browser.close().catch(() => {});
    browserPromise = puppeteer.launch(LAUNCH_OPTIONS);
    return browserPromise;
  }
  return browser;
}

export async function renderCard(
  baseUrl: string,
  postId: string,
  cardIdx: number,
): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setViewport({
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      deviceScaleFactor: 2,
    });

    const url = `${baseUrl}/render/${postId}/${cardIdx}`;
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 15000 });

    // Wait for fonts to finish loading
    await page.evaluate(() => document.fonts.ready);

    const screenshot = await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: CARD_WIDTH, height: CARD_HEIGHT },
    });

    return Buffer.from(screenshot);
  } finally {
    await page.close();
  }
}

export async function closeBrowser() {
  if (browserPromise) {
    const browser = await browserPromise;
    await browser.close();
    browserPromise = null;
  }
}
