import Picture from "../Picture/Picture";
import { SIDE } from "../../constants/constants";

import "./AnimatedElement.css";

export default function AnimatedElement({
  imageSrc,
  alt,
  side,
  onClick,
  value,
}) {
  return (
    <div
      className={`animated-element animated-element--${side === SIDE.LEFT ? "left" : "right"}`}
    >
      <button
        className="animated-element__content"
        onClick={onClick}
        type="button"
        aria-label={`Learn more about ${alt}`}
        aria-controls={`about-${value}`}
        data-value={value}
      >
        <Picture
          src={imageSrc}
          sizes="(min-width: 1920px) 170px, (min-width: 1400px) 150px, 120px"
          alt={alt}
          loading="lazy"
          draggable={false}
          data-value={value}
          width={120}
          height={100}
        />
      </button>
    </div>
  );
}
