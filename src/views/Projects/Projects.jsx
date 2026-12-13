import { useEffect, useRef, useSyncExternalStore } from "react";
import ProjectCard from "../../components/ProjectCard/ProjectCard.jsx";
import ProjectMiniCard from "../../components/ProjectMiniCard/ProjectMiniCard.jsx";
import useInfiniteHorizontalScroll, {
  getCopiesPerSide,
} from "../../hooks/useInfiniteHorizontalScroll.js";
import useReducedMotion from "../../hooks/useReducedMotion.js";
import { PROJECTS_DATA } from "../data/projects.data.js";
import "./Projects.css";

const MAX_FEATURED = 3;

const ORDERED_PROJECTS = PROJECTS_DATA.toSorted(
  (a, b) => (a.order ?? 99) - (b.order ?? 99),
);

const FEATURED_PROJECTS = ORDERED_PROJECTS
  .filter((project) => project.featured)
  .slice(0, MAX_FEATURED);

const FEATURED_IDS = new Set(FEATURED_PROJECTS.map((project) => project.id));
const ARCHIVE_PROJECTS = ORDERED_PROJECTS.filter(
  (project) => !FEATURED_IDS.has(project.id),
);

// Fallback: if no featured flags exist anywhere, keep the original all-large layout.
const PRIMARY_PROJECTS = FEATURED_PROJECTS.length > 0 ? FEATURED_PROJECTS : ORDERED_PROJECTS;
const SECONDARY_PROJECTS = FEATURED_PROJECTS.length > 0 ? ARCHIVE_PROJECTS : [];

const subscribeHydration = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

function ArchiveCarousel({ projects }) {
  const activeTransitionElRef = useRef(null);
  const transitionTimerRef = useRef(null);

  const reducedMotion = useReducedMotion();
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydrated,
    getServerHydrated,
  );

  const copiesPerSide = isHydrated ? getCopiesPerSide(projects.length) : 0;
  const totalCopies = copiesPerSide * 2 + 1;
  const canLoop = copiesPerSide > 0;

  const { trackRef, stepBy, shouldSuppressClick } = useInfiniteHorizontalScroll({
    itemCount: projects.length,
    copiesPerSide,
    reducedMotion,
  });

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      if (activeTransitionElRef.current) {
        activeTransitionElRef.current.style.viewTransitionName = "";
        activeTransitionElRef.current = null;
      }
    };
  }, []);

  const handleSelectTransition = (titleEl, transitionName, event) => {
    if (shouldSuppressClick()) {
      event.preventDefault();
      return;
    }

    if (activeTransitionElRef.current && activeTransitionElRef.current !== titleEl) {
      activeTransitionElRef.current.style.viewTransitionName = "";
    }

    if (titleEl) {
      titleEl.style.viewTransitionName = transitionName;
      activeTransitionElRef.current = titleEl;

      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = setTimeout(() => {
        if (activeTransitionElRef.current === titleEl) {
          titleEl.style.viewTransitionName = "";
          activeTransitionElRef.current = null;
        }
      }, 800);
    }
  };

  return (
    <div
      className="projects__archive"
      role="region"
      aria-roledescription="carousel"
      aria-labelledby="projects-archive-heading"
    >
      <h3 id="projects-archive-heading" className="projects__archive-heading">
        More projects
      </h3>

      <div className="projects__carousel">
        {canLoop && (
          <button
            type="button"
            className="projects__carousel-btn projects__carousel-btn--prev"
            aria-label="Scroll to previous projects"
            onClick={() => stepBy(-1)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 6L9 12L15 18"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        <div className="projects__archive-viewport">
          <div className={`projects__archive-mask${canLoop ? " projects__archive-mask--loop" : ""}`}>
            <div
              ref={trackRef}
              className={`projects__archive-track${canLoop ? " projects__archive-track--loop" : ""}`}
              data-character-ignore=""
              tabIndex={0}
              aria-label="Other projects list"
            >
              {Array.from({ length: totalCopies }, (_, copyIndex) => {
                const isClone = copyIndex !== copiesPerSide;
                return projects.map((project, itemIndex) => (
                  <div
                    key={`${copyIndex}-${project.id}`}
                    className="projects__archive-item"
                    data-copy-start={itemIndex === 0 ? copyIndex : undefined}
                  >
                    <ProjectMiniCard
                      id={project.id}
                      name={project.name}
                      realSrc={project.realSrc}
                      blueprintSrc={project.blueprintSrc}
                      isClone={isClone}
                      onSelectTransition={handleSelectTransition}
                    />
                  </div>
                ));
              })}
            </div>
          </div>
        </div>

        {canLoop && (
          <button
            type="button"
            className="projects__carousel-btn projects__carousel-btn--next"
            aria-label="Scroll to next projects"
            onClick={() => stepBy(1)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 6L15 12L9 18"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

export default function Projects() {
  return (
    <section className="projects blueprint-bg" id="projects" aria-labelledby="projects-heading">
      <h2 id="projects-heading" className="sr-only">Projects</h2>
      {PRIMARY_PROJECTS.map((project) => (
        <ProjectCard
          key={project.id}
          id={project.id}
          name={project.name}
          hook={project.hook}
          stack={project.stack}
          realSrc={project.realSrc}
          blueprintSrc={project.blueprintSrc}
        />
      ))}

      {SECONDARY_PROJECTS.length > 0 && <ArchiveCarousel projects={SECONDARY_PROJECTS} />}
    </section>
  );
}
