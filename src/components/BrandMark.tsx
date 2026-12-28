export function BrandMark({
  className = "h-7 w-7",
  tone = "auto",
}: {
  className?: string;
  tone?: "auto" | "light" | "dark";
}) {
  if (tone === "dark") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/campushive-mark-dark.png"
        alt="CampusHive"
        className={`${className} object-contain select-none`}
        draggable={false}
      />
    );
  }
  if (tone === "light") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/campushive-mark-light.png"
        alt="CampusHive"
        className={`${className} object-contain select-none`}
        draggable={false}
      />
    );
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/campushive-mark-light.png"
        alt="CampusHive"
        className={`${className} object-contain select-none dark:hidden`}
        draggable={false}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/campushive-mark-dark.png"
        alt="CampusHive"
        className={`${className} hidden object-contain select-none dark:block`}
        draggable={false}
      />
    </>
  );
}

export function BrandWordmark({
  className = "h-8 w-auto",
  tone = "auto",
}: {
  className?: string;
  tone?: "auto" | "light" | "dark";
}) {
  if (tone === "dark") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/campushive-logo-dark.png"
        alt="CampusHive"
        className={`${className} object-contain select-none`}
        draggable={false}
      />
    );
  }
  if (tone === "light") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/campushive-logo-light.png"
        alt="CampusHive"
        className={`${className} object-contain select-none`}
        draggable={false}
      />
    );
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/campushive-logo-light.png"
        alt="CampusHive"
        className={`${className} object-contain select-none dark:hidden`}
        draggable={false}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/campushive-logo-dark.png"
        alt="CampusHive"
        className={`${className} hidden object-contain select-none dark:block`}
        draggable={false}
      />
    </>
  );
}
