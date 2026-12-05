/**
 * Publish the Zebron Blog post "Who is Jensen Huang?": the life of Nvidia's
 * co-founder and CEO, how the company's chips came to power AI, the lessons
 * for people building tech careers, and where things stand after the
 * November 2026 board investigation.
 *
 * Facts were checked on 5 December 2026. The "In the news" section is based
 * on Nvidia's own statements and SEC filings (listed at the end of the post).
 * The investigation was still open on that date: update that section when it
 * concludes or when Huang's role changes.
 *
 * Usage (from the project root, same credentials as the other seed scripts):
 *   node scripts/seed-blog-who-is-jensen-huang.mjs                     # dry run
 *   node scripts/seed-blog-who-is-jensen-huang.mjs --apply --draft     # save as a draft to review first
 *   node scripts/seed-blog-who-is-jensen-huang.mjs --apply             # publish
 *   node scripts/seed-blog-who-is-jensen-huang.mjs --apply --pin       # publish and pin it to the top of the blog
 *   node scripts/seed-blog-who-is-jensen-huang.mjs --apply --overwrite # replace it (comments, reactions and date are kept)
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const DRAFT = args.has("--draft");
const OVERWRITE = args.has("--overwrite");
const PIN = args.has("--pin");

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const db = getFirestore();

const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

const POST = {
  id: "who-is-jensen-huang",
  title: "Who is Jensen Huang? The Nvidia founder behind the chips that power AI",
  topic: "AI",
  cover: "slate",
  // Cover and inline photo: Anders Eidesvik, CC BY 4.0, Wikimedia Commons (credited in the post).
  coverImage:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Jensen_huang_stanford_2026-04-09_011.jpg/1280px-Jensen_huang_stanford_2026-04-09_011.jpg",
  coverImageAlt:
    "Jensen Huang, in his black leather jacket, speaking on stage at Stanford Graduate School of Business in April 2026",
  excerpt:
    "From washing dishes at Denny's to leading one of the world's most valuable companies: the life of Nvidia's co-founder, how his graphics chips became the engine of AI, what tech learners can take from his story, and the questions his company faces today.",
  content: `
If you use ChatGPT, Gemini, Claude or almost any other AI tool, the answer was very likely computed on an **Nvidia** chip. The man who co-founded Nvidia in 1993 and has led it for more than three decades is **Jensen Huang**. Here is who he is, how he got there, and why his story matters for anyone building a career in tech.

*Cover photo: Jensen Huang speaking at Stanford Graduate School of Business, 9 April 2026. Photo by Anders Eidesvik, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jensen_huang_stanford_2026-04-09_011.jpg).*

# Early life: from Taiwan to Kentucky to Oregon

Jen-Hsun "Jensen" Huang was born on **17 February 1963 in Taiwan**. His family lived in Thailand for some years, and around the age of nine he was sent to the United States with his older brother to live with relatives. They enrolled him at a boarding school in rural Kentucky, where he has said he cleaned bathrooms as one of his chores.

His parents later joined their sons in the U.S., and the family settled near **Portland, Oregon**. Huang went to Aloha High School, finished early, and as a teenager worked at a **Denny's** restaurant as a dishwasher, busboy and waiter. He often says that job taught him to work hard and to talk to anyone.

# Education and first jobs

- **Oregon State University:** bachelor's degree in electrical engineering (1984). He chose it for its engineering program and affordable tuition.
- **First jobs:** chip design at **AMD** and then **LSI Logic**, where he learned both engineering and how a chip business is run.
- **Stanford University:** master's degree in electrical engineering (1992), studied part time while he worked.

# Founding Nvidia (1993)

In 1993, at age 30, Huang met two engineers, **Chris Malachowsky** and **Curtis Priem**, at a Denny's in San Jose, California, to plan a company. Their bet: personal computers would need special chips to draw 3D graphics for games and video. They called the company **Nvidia**, and Huang became its CEO. Apart from 11 days in November 2026 (see below), he has held that job ever since, which makes him one of the longest-serving founder CEOs in tech.

The early years were close to failure. Nvidia's first chip did not sell well, and the company came near to running out of money before its RIVA 128 chip succeeded in 1997.

# How a gaming chip became the engine of AI

| Year | Milestone |
| --- | --- |
| 1999 | Nvidia goes public and launches the GeForce 256, which it markets as the world's first **GPU** (graphics processing unit) |
| 2006 | **CUDA**: software that lets programmers use GPUs for any heavy calculation, not just graphics |
| 2012 | Researchers train **AlexNet**, a breakthrough image-recognition network, on two Nvidia gaming GPUs, and deep learning takes off |
| 2016 | Huang personally delivers the first **DGX-1** AI supercomputer to OpenAI |
| 2022–2023 | ChatGPT launches, demand for AI chips explodes, and Nvidia passes **$1 trillion** in market value |
| 2025 | Nvidia becomes the first company ever worth **$4 trillion**, then **$5 trillion** |

The key idea: a GPU does thousands of small calculations at the same time. That is exactly what graphics need, and it turned out to be exactly what training AI models needs too. Huang spent years investing in CUDA when few people saw the point, so when AI arrived, Nvidia's chips and software were ready and most AI developers already knew how to use them.

# His leadership style

- **The black leather jacket.** His trademark at every product launch.
- **A very flat organization.** Huang has said he has dozens of people reporting directly to him and avoids one-on-one meetings so information is shared with everyone at once.
- **"Pain and suffering."** In a 2024 talk at Stanford he told students he wished them "ample doses of pain and suffering," because, he said, resilience and character come from hard times.
- **Long-term bets.** CUDA took about a decade to pay off.

He is married to **Lori Huang**, whom he met at Oregon State; they have two children. The family foundation has given to education, including the engineering buildings named after him at Stanford and Oregon State.

# In the news: the November 2026 investigation

Huang's leadership has been in the headlines in recent weeks. According to Nvidia's own statements and filings with the U.S. Securities and Exchange Commission:

- **8 November 2026:** the board opened an independent investigation after news reports that Huang had been the target of a foreign intelligence effort.
- **12 November 2026:** Nvidia announced that Huang had resigned as CEO and as a board member. Chief Financial Officer Colette Kress became interim CEO.
- **23 November 2026:** the board unanimously **reinstated Huang as President and CEO**, saying it had been told by senior U.S. government officials that this poses no national security risk.
- **4 December 2026:** in a filing, Nvidia said the investigation, which also covers workplace-relationship policies and export-control rules, is **still ongoing**, and that its quarterly report would be filed late.

The investigation has not concluded, and no findings have been published. We will update this post when there is more to report.

# What tech learners can take from his story

![Jensen Huang surrounded by students after his talk in a Stanford computer science course, April 2026](https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Jensen_huang_stanford_2026-04-30_019.jpg/1280px-Jensen_huang_stanford_2026-04-30_019.jpg)

*Photo by Anders Eidesvik, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jensen_huang_stanford_2026-04-30_019.jpg).*

1. **Your starting point does not decide your ending point.** Huang arrived in the U.S. as a child, alone with his brother, and worked restaurant shifts as a teenager.
2. **Fundamentals compound.** An electrical engineering degree and years of chip design came before any company.
3. **Learn the tools behind the trend.** CUDA, Python and GPUs are still at the center of AI work. If you are learning AI, try a project that runs on a GPU, for example in free notebooks such as Google Colab.
4. **Keep learning while you work.** His Stanford master's degree was done part time.
5. **Leadership carries responsibility.** The scrutiny Nvidia faces today is a reminder that governance, compliance and trust matter as much as technology.

Want to start? Browse [courses](https://zebron.org/courses) and [bootcamps](https://zebron.org/bootcamps) on Zebron, or try code in the [Coding Lab](https://zebron.org/coding-lab).

*This post was written by the Zebron Editorial Team from public sources, checked on 5 December 2026. Zebron has no connection with Nvidia.*

# Sources

- [Britannica: Jensen Huang](https://www.britannica.com/biography/Jensen-Huang)
- [Wikipedia: Jensen Huang](https://en.wikipedia.org/wiki/Jensen_Huang)
- [Stanford Engineering: Jensen Huang, 2018 Engineering Hero](https://engineering.stanford.edu/about/heroes/2018-heroes/jensen-huang)
- [Nvidia: Statement from the NVIDIA Board of Directors (8 November 2026)](https://investor.nvidia.com/news/press-release-details/2026/Statement-from-NVIDIA-Board-of-Directors/default.aspx)
- [Nvidia SEC filing: CEO transition (12 November 2026)](https://www.sec.gov/Archives/edgar/data/0001045810/000104581026000082/nvidiaannouncesceotransiti.htm)
- [Nvidia SEC filing: CEO reinstated (23 November 2026)](https://www.sec.gov/Archives/edgar/data/0001045810/000104581026000090/nov23pressrelease.htm)
- [Nvidia SEC filing: notice of late quarterly report (4 December 2026)](https://www.sec.gov/Archives/edgar/data/0001045810/000104581026000095/q3fy27nt10-q.htm)
`,
};

async function main() {
  const content = POST.content.trim();
  const ref = db.collection("blogPosts").doc(POST.id);
  const existing = await ref.get();

  console.log(`${APPLY ? "Writing" : "Dry run:"} 1 post to ${PROJECT_ID} as ${DRAFT ? "a draft" : "published"}${PIN ? ", pinned" : ""}\n`);

  if (existing.exists && !OVERWRITE) {
    console.log(`  skip    ${POST.id} (already exists; use --overwrite to replace)`);
    return;
  }

  const keptDate = existing.exists ? existing.get("publishedAt") : null;
  const data = {
    section: "public",
    organizationId: null,
    title: POST.title,
    excerpt: POST.excerpt,
    content,
    topic: POST.topic,
    cover: POST.cover,
    coverImage: POST.coverImage,
    coverImageAlt: POST.coverImageAlt,
    pinned: PIN,
    readingMinutes: readingMinutes(content),
    status: DRAFT ? "draft" : "published",
    reviewNote: null,
    authorId: "zebron-editorial",
    authorName: "Zebron Editorial Team",
    related: [],
    countries: [],
    updatedAt: FieldValue.serverTimestamp(),
    publishedAt: DRAFT ? null : keptDate ?? Timestamp.now(),
    publishAt: null,
    ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  };

  console.log(`  ${existing.exists ? "replace" : "create "} ${POST.id}  [${POST.topic}, ${data.readingMinutes} min read]`);

  if (APPLY) {
    await ref.set(data, { merge: true });
  }

  console.log(APPLY ? "\nDone. Open /blog to see it." : "\nNothing written. Add --apply to publish.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
