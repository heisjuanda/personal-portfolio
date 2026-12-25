import { useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import PaperContainer from "../PaperContainer/PaperContainer";
import Picture from "../Picture/Picture";
import useReducedMotion from "../../hooks/useReducedMotion.js";
import { loadMotion } from "../../utils/loadMotion.js";
import "./ProjectCard.css";

export default function ProjectCard({ id, name, hook, stack, realSrc, blueprintSrc }) {
  const cardRef = useRef(null);
  const realImageRef = useRef(null);
  const revealRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!cardRef.current || !realImageRef.current || !revealRef.current) return;

    if (reducedMotion) return;

    let cancelled = false;
    let ctx = null;

    loadMotion().then(({ gsap }) => {
      if (cancelled || !cardRef.current) return;

      ctx = gsap.context(() => {
        gsap.set(revealRef.current, { yPercent: -100, visibility: "visible" });
        gsap.set(realImageRef.current, { yPercent: 100 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: cardRef.current,
            start: "top bottom",
            end: "center center",
            scrub: 0.5,
          },
        });

        tl.to(revealRef.current, { yPercent: 0, ease: "none" }, 0).to(
          realImageRef.current,
          { yPercent: 0, ease: "none" },
          0,
        );
      });
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [reducedMotion]);

  return (
    <div ref={cardRef} className="project-spec-row">
      <div className="project-spec-row__visual">
        <Link
          to={`/projects/${id}`}
          viewTransition
          className="project-spec-row__visual-link"
          aria-label={`View project: ${name}`}
        >
          <div className="blueprint-card__scanner-zone">
            <img
              src="images/pin.avif"
              alt=""
              className="blueprint-card__pin"
              loading="lazy"
              draggable={false}
            />
            <Picture
              src={realSrc}
              sizes="(max-width: 340px) 100vw, 300px"
              alt={name}
              className="blueprint-card__img blueprint-card__img--sketch"
              draggable={false}
              loading="lazy"
            />

            <div ref={revealRef} className="blueprint-card__reveal">
              <Picture
                ref={realImageRef}
                src={blueprintSrc}
                sizes="(max-width: 340px) 100vw, 300px"
                alt={`Blueprint sketch of ${name}`}
                className="blueprint-card__img blueprint-card__img--real"
                draggable={false}
                loading="lazy"
              />
            </div>
          </div>
        </Link>
      </div>

      <div className="project-spec-row__details">
        <Link to={`/projects/${id}`} viewTransition className="project-spec-row__text-link">
          <h3 className="project-spec-row__title" style={{ viewTransitionName: `project-title-${id}` }}>
            {name}
          </h3>
          {hook && <p className="project-spec-row__hook">{hook}</p>}
          <PaperContainer className="project-spec-row__description-container">
            <p className="project-spec-row__description">{stack}</p>
          </PaperContainer>
          <span className="project-spec-row__hint" aria-hidden="true">&rarr; case study</span>
        </Link>
      </div>
    </div>
  );
}

