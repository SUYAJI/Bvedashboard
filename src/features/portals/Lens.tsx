// A round piece of glass with another place behind it. The place moves a little against the glass
// as the pointer passes, the way a view does through a window, and bends where the glass curves.
import './lens.css';

export function Lens({ src }: { src: string }) {
  return (
    <span className="lens" aria-hidden="true">
      <img src={src} alt="" width="384" height="384" decoding="async" />
      <img className="lens-edge" src={src} alt="" width="384" height="384" decoding="async" />
    </span>
  );
}
