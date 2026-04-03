// const puppeteer = require("puppeteer");
// const Internship = require("../models/Internship/Internship.model");

// const scrapeInternshala = async () => {
//   try {
//     const browser = await puppeteer.launch({ headless: true });
//     const page = await browser.newPage();

//     await page.goto(
//       "https://internshala.com/internships/work-from-home-internships/",
//       { waitUntil: "networkidle2" }
//     );

//     // IMPORTANT: wait for cards to load
//     await page.waitForSelector(".individual_internship", { timeout: 10000 });

//     const jobs = await page.evaluate(() => {
//       const data = [];
//       const cards = document.querySelectorAll(".individual_internship");

//       cards.forEach((card, index) => {
//         if (index < 10) {
//           const title =
//             card.querySelector(".job-title-href")?.innerText?.trim();

//           const company =
//             card.querySelector(".company-name")?.innerText?.trim();

//           const location =
//             card.querySelector(".locations span")?.innerText?.trim();

//           const stipend =
//             card.querySelector(".stipend")?.innerText?.trim();

//           const linkElement = card.querySelector(".job-title-href");
//           const link = linkElement
//             ? "https://internshala.com" + linkElement.getAttribute("href")
//             : null;

//           if (title && company && location && link) {
//             data.push({
//               title,
//               company,
//               location,
//               stipend,
//               applyLink: link,
//               platform: "Internshala",
//             });
//           }
//         }
//       });

//       return data;
//     });

//     console.log("Scraped Jobs:", jobs.length);

//     for (let job of jobs) {
//       const exists = await Internship.findOne({
//         applyLink: job.applyLink,
//       });

//       if (!exists) {
//         await Internship.create({
//           ...job,
//           approved: false,
//           source: "scraped",
//         });
//       }
//     }

//     await browser.close();
//     console.log("✅ Internshala scraping completed");
//   } catch (err) {
//     console.error("❌ Internshala Scraper Error:", err.message);
//   }
// };

// module.exports = scrapeInternshala;

const puppeteer = require("puppeteer");
const Internship = require("../models/Internship/Internship.model");

const scrapeInternshala = async () => {
  let browser;

  try {
    browser = await puppeteer.launch({
      headless: false, // keep false for testing
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
      ],
    });

    const page = await browser.newPage();

    // Remove webdriver flag
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false,
      });
    });

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
    );

    console.log("Opening Internshala...");
    await page.goto(
      "https://internshala.com/internships/work-from-home-internships/",
      { waitUntil: "domcontentloaded" }
    );

    // Wait manually instead of waitForSelector
    await new Promise(resolve => setTimeout(resolve, 5000));

    const jobs = await page.$$eval(".individual_internship", cards =>
      cards.slice(0, 10).map(card => {
        const title =
          card.querySelector(".job-title-href")?.innerText?.trim();
        const company =
          card.querySelector(".company-name")?.innerText?.trim();
        const location =
          card.querySelector(".locations span")?.innerText?.trim();
        const stipend =
          card.querySelector(".stipend")?.innerText?.trim();

        const linkElement = card.querySelector(".job-title-href");
        const link = linkElement
          ? "https://internshala.com" + linkElement.getAttribute("href")
          : null;

        return { title, company, location, stipend, applyLink: link };
      })
    );

    console.log("Scraped Jobs:", jobs.length);

    let newCount = 0;

    for (let job of jobs) {
      if (!job.title || !job.company || !job.location || !job.applyLink)
        continue;

      const exists = await Internship.findOne({
        applyLink: job.applyLink,
      });

      if (!exists) {
        await Internship.create({
          ...job,
          platform: "Internshala",
          approved: false,
        });
        newCount++;
      }
    }

    console.log("New Jobs Added:", newCount);
    console.log("✅ Internshala scraping completed");

  } catch (err) {
    console.error("❌ Internshala Scraper Error:", err.message);
  } finally {
    if (browser) await browser.close();
  }
};

module.exports = scrapeInternshala;
