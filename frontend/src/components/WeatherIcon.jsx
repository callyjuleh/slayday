
import {
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  CloudDrizzle,
  CloudLightning,
  CloudSnow,
  CloudFog,
} from "lucide-react";

export default function WeatherIcon({ code, size = 20, className = "" }) {
  let Icon = CloudSun;

  if (code === 0) {
    Icon = Sun;
  } else if ([1, 2].includes(code)) {
    Icon = CloudSun;
  } else if (code === 3) {
    Icon = Cloud;
  } else if ([45, 48].includes(code)) {
    Icon = CloudFog;
  } else if ([51, 53, 55, 56, 57].includes(code)) {
    Icon = CloudDrizzle;
  } else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    Icon = CloudRain;
  } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
    Icon = CloudSnow;
  } else if ([95, 96, 99].includes(code)) {
    Icon = CloudLightning;
  }

  return <Icon size={size} className={className} />;
}
