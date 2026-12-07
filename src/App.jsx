import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import "./App.css";
import ThemeToggle from "./components/ThemeToggle";
import { Crab } from "./components/Crab";

function App() {
  const [sections, setSections] = useState([]);

  useEffect(() => {
    fetch("/projects.json")
      .then((response) => response.json())
      .then((data) => setSections(data.sections))
      .catch((error) => console.error("Error fetching projects:", error));
  }, []);

  const linkBtnClass =
    "smallEnlarge iconButton !px-2 sm:!px-3 font-semibold text-primary hover:text-secondary transition";

  return (
    <div className="App">
      <Crab />
      <div className="grid gap-x-12 mt-4 grid-cols-1 gap-y-4 mb-12">
        <div className="flex items-center justify-between gap-2">
          <h1 className="whitespace-nowrap text-sm font-normal lowercase sm:text-lg">
            Francesco Zonaro
          </h1>
          <div className="flex items-center sm:space-x-2">
            <a
              href="https://github.com/francescozonaro"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Github"
              className={linkBtnClass}
            >
              <FaGithub className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">Github</span>
            </a>
            <a
              href="https://www.linkedin.com/in/francesco-zonaro-211234248/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Linkedin"
              className={linkBtnClass}
            >
              <FaLinkedin className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">Linkedin</span>
            </a>
            <ThemeToggle className="-mr-1" />
          </div>
        </div>

        {sections.map((section) => (
          <div key={section.title} className="mt-8 text-left">
            <h2 className="mb-3 text-sm font-bold">{section.title}</h2>
            <div className="border-b border-primary/20">
              {section.entries.map((item) => (
                <Entry key={item.title} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Year (or a hyphen) + name; the whole row links to the entry's first link (internal route, or PDF/site in a new tab).
function Entry({ item }) {
  const url = item.links[0].url;
  const cls =
    "group flex gap-6 text-sm border-t border-primary/20 py-3 text-primary hover:text-secondary transition";
  const body = (
    <>
      <span className="w-12 flex-shrink-0 text-primary/50 transition-colors group-hover:text-secondary">
        {item.year === "-" ? (
          <span className="inline-block w-[4ch] text-center text-xl leading-none">
            -
          </span>
        ) : (
          item.year
        )}
      </span>
      <span>{item.title}</span>
    </>
  );
  return url.startsWith("/#/") ? (
    <Link to={url.slice(2)} className={cls}>
      {body}
    </Link>
  ) : (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  );
}

export default App;
