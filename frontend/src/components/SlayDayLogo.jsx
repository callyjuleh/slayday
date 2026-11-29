export default function SlayDayLogo({ size = 40, className = "" }) {
  return (
    <img
      src="/slayday-logo.png"
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = "/slayday-logo.svg";
      }}
      width={size * 2.8}
      height={size}
      alt="SlayDay"
      className={className}
      style={{ objectFit: "contain" }}
    />
  );
}
