import Svg, { Defs, FeBlend, FeColorMatrix, FeComposite, FeFlood, FeGaussianBlur, FeOffset, Filter, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  width?: number;
  height?: number;
};

export function HomeServiceIcon({ width = 68, height = 68 }: IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 68 68" fill="none">
      <G filter="url(#filter0_d_home)">
        <Rect x="2" y="1" width="64" height="64" rx="16" fill="white" />
        <Path
          d="M40.25 29.25H42.75V26.75H40.25V29.25V29.25M40.25 34.25H42.75V31.75H40.25V34.25V34.25M40.25 39.25H42.75V36.75H40.25V39.25V39.25M40.25 44.25V41.75H45.25V24.25H34V26L31.5 24.1875V21.75H47.75V44.25H40.25V44.25M20.25 44.25V31.75L29 25.5L37.75 31.75V44.25H30.25V38H27.75V44.25H20.25V44.25M22.75 41.75H25.25V35.5H32.75V41.75H35.25V33L29 28.5625L22.75 33V41.75V41.75M40.25 30.5V30.5V30.5V30.5V30.5V30.5V30.5V30.5M32.75 41.75V41.75V35.5H25.25V41.75V41.75V35.5H29H32.75V41.75V41.75"
          fill="#0057D2"
        />
      </G>
      <Defs>
        <Filter id="filter0_d_home" x="0" y="0" width="68" height="68" filterUnits="userSpaceOnUse">
          <FeFlood floodOpacity="0" result="BackgroundImageFix" />
          <FeColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <FeOffset dy="1" />
          <FeGaussianBlur stdDeviation="1" />
          <FeComposite in2="hardAlpha" operator="out" />
          <FeColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.05 0" />
          <FeBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_home" />
          <FeBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_home" result="shape" />
        </Filter>
      </Defs>
    </Svg>
  );
}

export function BathroomServiceIcon({ width = 68, height = 68 }: IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 68 68" fill="none">
      <G filter="url(#filter0_d_bath)">
        <Rect x="2" y="1" width="64" height="64" rx="16" fill="white" />
        <Path
          d="M27.75 29.25C27.0625 29.25 26.474 29.0052 25.9844 28.5156C25.4948 28.026 25.25 27.4375 25.25 26.75C25.25 26.0625 25.4948 25.474 25.9844 24.9844C26.474 24.4948 27.0625 24.25 27.75 24.25C28.4375 24.25 29.026 24.4948 29.5156 24.9844C30.0052 25.474 30.25 26.0625 30.25 26.75C30.25 27.4375 30.0052 28.026 29.5156 28.5156C29.026 29.0052 28.4375 29.25 27.75 29.25V29.25M25.25 45.5C24.8958 45.5 24.599 45.3802 24.3594 45.1406C24.1198 44.901 24 44.6042 24 44.25V44.25C23.3125 44.25 22.724 44.0052 22.2344 43.5156C21.7448 43.026 21.5 42.4375 21.5 41.75V34.25H25.25V33.3125C25.25 32.5208 25.5208 31.8542 26.0625 31.3125C26.6042 30.7708 27.2708 30.5 28.0625 30.5C28.4792 30.5 28.8646 30.5833 29.2188 30.75C29.5729 30.9167 29.8958 31.1458 30.1875 31.4375L31.9375 33.375C32.1042 33.5417 32.2656 33.6979 32.4219 33.8438C32.5781 33.9896 32.75 34.125 32.9375 34.25H41.5V24.0625C41.5 23.7708 41.3958 23.5208 41.1875 23.3125C40.9792 23.1042 40.7292 23 40.4375 23C40.3125 23 40.1927 23.026 40.0781 23.0781C39.9635 23.1302 39.8542 23.2083 39.75 23.3125L38.1875 24.875C38.2917 25.2292 38.3125 25.5781 38.25 25.9219C38.1875 26.2656 38.0625 26.5833 37.875 26.875L34.4375 23.375C34.7292 23.1875 35.0417 23.0677 35.375 23.0156C35.7083 22.9635 36.0417 23 36.375 23.125L37.9375 21.5625C38.2708 21.2292 38.651 20.9688 39.0781 20.7812C39.5052 20.5938 39.9583 20.5 40.4375 20.5C41.4375 20.5 42.2812 20.8438 42.9688 21.5312C43.6562 22.2188 44 23.0625 44 24.0625V34.25H46.5V41.75C46.5 42.4375 46.2552 43.026 45.7656 43.5156C45.276 44.0052 44.6875 44.25 44 44.25V44.25C44 44.6042 43.8802 44.901 43.6406 45.1406C43.401 45.3802 43.1042 45.5 42.75 45.5H25.25V45.5M24 41.75H44V41.75V41.75V36.75H24V41.75V41.75V41.75V41.75M24 41.75V41.75V41.75V41.75H44V41.75V41.75V41.75H24V41.75"
          fill="#006499"
        />
      </G>
      <Defs>
        <Filter id="filter0_d_bath" x="0" y="0" width="68" height="68" filterUnits="userSpaceOnUse">
          <FeFlood floodOpacity="0" result="BackgroundImageFix" />
          <FeColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <FeOffset dy="1" />
          <FeGaussianBlur stdDeviation="1" />
          <FeComposite in2="hardAlpha" operator="out" />
          <FeColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.05 0" />
          <FeBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_bath" />
          <FeBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_bath" result="shape" />
        </Filter>
      </Defs>
    </Svg>
  );
}
