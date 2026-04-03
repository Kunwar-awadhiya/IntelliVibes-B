const puppeteer = require("puppeteer");
const Internship = require("../models/Internship/Internship.model");

const scrapeFreshersworld = async () => {
  let browser;

  try {
    console.log("Opening Freshersworld...");

    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    await page.goto(
      "https://www.freshersworld.com/internship-jobs",
      { waitUntil: "networkidle2" }
    );

    await new Promise(resolve => setTimeout(resolve, 5000));

    const jobs = await page.evaluate(() => {
      const data = [];

      const cards = document.querySelectorAll(
        ".job-container"
      );

      cards.forEach((card, index) => {
        if (index < 15) {
          const title =
            card.querySelector("h3")?.innerText?.trim();

          const company =
            card.querySelector(".company-name")?.innerText?.trim();

          const location =
            card.querySelector(".location")?.innerText?.trim();

          const linkElement =
            card.querySelector("a");

          const link = linkElement
            ? linkElement.href
            : null;

          if (title && link) {
            data.push({
              title,
              company,
              location,
              applyLink: link,
            });
          }
        }
      });

      return data;
    });

    console.log("Freshersworld Jobs Found:", jobs.length);

    let newCount = 0;

    for (let job of jobs) {
      const exists = await Internship.findOne({
        applyLink: job.applyLink,
      });

      if (!exists) {
        await Internship.create({
  title: job.title,
  company: job.company || "Not Mentioned",
  location: job.location || "Not Mentioned",
  stipend: "Not Disclosed",
  applyLink: job.applyLink,
  platform: "Freshersworld",
  approved: false,
});


        newCount++;
      }
    }

    console.log("Freshersworld New Jobs:", newCount);
    console.log("✅ Freshersworld scraping completed");

  } catch (err) {
    console.error("❌ Freshersworld Error:", err.message);
  } finally {
    if (browser) await browser.close();
  }
};

module.exports = scrapeFreshersworld;