import React from "react";
import Svg, { Path } from "react-native-svg";

export default function JellyIcon ({
  color,
  size,
  fill = "none"
}: {
  color: string;
  size: number;
  fill?: string
}) {
  return (
    <Svg
      width={size.toString()}
      height={size.toString()}
      viewBox="0 0 512 512"
      fill={color}
    >
      <Path
        d="M144.605 210.554C144.605 210.554 77.2432 260.607 137.364 313.076C55.3782 385.285 145.043 494.411 230.178 447.211C247.206 444.733 268.039 445.015 286.788 447.211C368.412 501.875 453.985 380.912 376.749 313.076C416.025 279.048 401.763 230.751 368.631 210.554C380.608 189.387 383.386 176.634 376.749 151.28C428.313 82.3462 350.638 20.2182 295.784 67.6374C266.821 55.3435 247.512 55.7826 218.988 67.6374C166.546 21.9744 81.8509 82.3462 137.364 151.28C128.889 174.103 131.194 187.102 144.605 210.554Z"
        fill={color}
        stroke={color}
        strokeWidth="32"
      />
    </Svg>
  );
}
