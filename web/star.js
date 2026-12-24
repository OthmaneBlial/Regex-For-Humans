const key = "regex-for-humans:star";
let waiting = false;

/** Ask once, after a regex of their own was read and they had time to use the answer.
 * @param {HTMLElement} after @param {(english: string) => string} [say]
 */
export function askForStar(after, say = (text) => text) {
  if (waiting) return;
  waiting = true;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    return; // Without storage we could not remember the answer, so do not ask.
  }
  window.setTimeout(() => {
    const done = () => {
      box.remove();
      try {
        localStorage.setItem(key, "asked");
      } catch {
        /* Asked once in this visit is enough. */
      }
    };
    const box = document.createElement("aside");
    box.className = "star-ask";
    const text = document.createElement("p");
    text.textContent = say("Was this reading useful? A star helps other people find it.");
    const link = document.createElement("a");
    link.className = "button";
    link.href = "https://github.com/OthmaneBlial/Regex-For-Humans";
    link.textContent = say("Star it on GitHub");
    const close = document.createElement("button");
    close.type = "button";
    close.className = "button quiet";
    close.textContent = say("No thanks");
    link.addEventListener("click", done);
    close.addEventListener("click", done);
    box.append(text, link, close);
    after.append(box);
  }, 12_000);
}
