import ZAI from "z-ai-web-dev-sdk";
import fs from "fs";

const jobs: { prompt: string; out: string; size: "1344x768" | "1024x1024" }[] = [
  {
    prompt:
      "wide interior photo of a premium home appliance showroom, rows of modern refrigerators and washing machines on display, bright clean lighting, subtle blue accents, professional commercial photography, high quality, no text, no words",
    out: "public/uploads/seed/banner1.jpg",
    size: "1344x768",
  },
  {
    prompt:
      "wide photo of a bright modern kitchen with premium stainless steel home appliances, oven and microwave, warm natural light through window, professional interior photography, high quality, no text, no words",
    out: "public/uploads/seed/banner2.jpg",
    size: "1344x768",
  },
  {
    prompt:
      "wide photo of a modern electronics store interior with a wall of flat screen televisions displaying colorful screens, clean minimal design, bright lighting, professional photography, high quality, no text, no words",
    out: "public/uploads/seed/banner3.jpg",
    size: "1344x768",
  },
  {
    prompt:
      "professional product photo of a modern white split air conditioner indoor unit mounted on a clean light gray wall, minimal, studio lighting, high quality, no text, no brand names",
    out: "public/uploads/seed/ac.jpg",
    size: "1024x1024",
  },
  {
    prompt:
      "friendly appliance store employee presenting a stainless steel refrigerator in a bright showroom, customer perspective, professional photography, high quality, no text",
    out: "public/uploads/seed/store-story.jpg",
    size: "1024x1024",
  },
  {
    prompt:
      "cozy modern kitchen interior with stainless steel appliances and wooden accents, soft daylight, professional interior photography, high quality, no text",
    out: "public/uploads/seed/kitchen-story.jpg",
    size: "1024x1024",
  },
];

const zai = await ZAI.create();
for (const job of jobs) {
  let done = false;
  for (let attempt = 1; attempt <= 3 && !done; attempt++) {
    try {
      const res = await zai.images.generations.create({
        prompt: job.prompt,
        size: job.size,
      });
      const b64 = res.data?.[0]?.base64;
      if (!b64) throw new Error("empty base64");
      fs.writeFileSync(job.out, Buffer.from(b64, "base64"));
      console.log("OK", job.out);
      done = true;
    } catch (e) {
      console.log(`attempt ${attempt} failed for ${job.out}:`, (e as Error).message);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  if (!done) console.log("FAILED", job.out);
}
console.log("generation batch done");
