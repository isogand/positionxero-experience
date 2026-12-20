import { defineConfig } from "vite";
import { projects } from "./src/projects.js";

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text) =>
  text.replace(/[&<>"]/g, (character) => entities[character]);

function projectTitle(name) {
  let index = 0;
  return name
    .split(" ")
    .map(
      (word) =>
        `<span>${Array.from(
          word,
          (letter) => `<i style="--letter:${index++}">${escape(letter)}</i>`,
        ).join("")}</span>`,
    )
    .join(" ");
}

const projectSections = () =>
  projects
    .map(
      ({ result, type, name, summary, tags }, index) => `
    <section class="chapter project" data-scene="proof" id="project-${index + 1}">
      <div class="copy">
        <a class="eyebrow" href="#">Selected work ↗</a>
        <p class="result">${escape(result)} <span>${escape(type)}</span></p>
        <h2><a href="#" aria-label="${escape(name)}">${projectTitle(name)}</a></h2>
        <p>${escape(summary)}</p>
        <p class="tags">${tags.map((tag) => `<span>${escape(tag)}</span>`).join("")}</p>
      </div>
    </section>`,
    )
    .join("");

export default defineConfig({
  plugins: [
    {
      name: "render-project-sections",
      transformIndexHtml(html) {
        return html.replace("<!-- projects -->", projectSections);
      },
    },
  ],
});
