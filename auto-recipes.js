import Parser from "rss-parser";
import fetch from "node-fetch";

const parser = new Parser();

const {
  WORDPRESS_URL,
  WORDPRESS_USER,
  WORDPRESS_APP_PASS
} = process.env;

// روابط RSS لمواقع الطبخ
const FEEDS = [
  "https://www.allrecipes.com/feed/",
  "https://www.bbcgoodfood.com/feed",
  "https://www.simplyrecipes.com/feed"
];

async function fetchRecipes() {
  for (const feed of FEEDS) {
    console.log(`🧩 Fetching: ${feed}`);
    const data = await parser.parseURL(feed);

    for (const item of data.items.slice(0, 5)) {
      const title = item.title;
      const description = item.contentSnippet || "";
      const link = item.link;
      const imageMatch = item.content?.match(/<img.*?src="(.*?)"/);
      const image = imageMatch ? imageMatch[1] : "";

      await publishToWordpress({ title, description, link, image });
    }
  }
}

async function publishToWordpress(recipe) {
  const content = `
    <p>${recipe.description}</p>
    <p><a href="${recipe.link}" target="_blank">View full recipe</a></p>
    ${recipe.image ? `<img src="${recipe.image}" alt="${recipe.title}" />` : ""}
  `;

  const response = await fetch(`${WORDPRESS_URL}/wp-json/wp/v2/posts`, {
    method: "POST",
    headers: {
      "Authorization": "Basic " + Buffer.from(`${WORDPRESS_USER}:${WORDPRESS_APP_PASS}`).toString("base64"),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      title: recipe.title,
      content: content,
      status: "publish"
    })
  });

  if (response.ok) {
    const json = await response.json();
    console.log(`✅ Published: ${json.title.rendered}`);
  } else {
    console.error(`❌ Failed: ${response.status}`);
  }
}

fetchRecipes()
  .then(() => console.log("✅ Done fetching recipes!"))
  .catch((err) => console.error(err));