import { useRef } from "react";
import { Link } from "react-router-dom";
import Picture from "../Picture/Picture";
import "./ProjectMiniCard.css";

export default function ProjectMiniCard({
  id,
  name,
  blueprintSrc,
  realSrc,
  isClone = false,
  onSelectTransition,
}) {
  const titleRef = useRef(null);
  const TitleTag = isClone ? "span" : "h4";

  const handleClick = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    onSelectTransition?.(titleRef.current, `project-title-${id}`, event);
  };

  return (
    <Link
      to={`/projects/${id}`}
      viewTransition
      className="project-mini"
      aria-label={isClone ? undefined : `View project: ${name}`}
      aria-hidden={isClone || undefined}
      tabIndex={isClone ? -1 : undefined}
      draggable={false}
      onClick={handleClick}
    >
      <span className="project-mini__frame">
        <img
          src="images/pin.avif"
          alt=""
          className="project-mini__pin"
          width="28"
          height="28"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <Picture
          src={blueprintSrc ?? realSrc}
          sizes="176px"
          alt={isClone ? "" : `Blueprint sketch of ${name}`}
          className="project-mini__img"
          width="176"
          height="176"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </span>

      <TitleTag ref={titleRef} className="project-mini__title">
        {name}
      </TitleTag>
    </Link>
  );
}
