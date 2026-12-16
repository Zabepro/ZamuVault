import brandIcon from '../../packaging/Assets/ZamuVault.svg';
import holidayBrandIcon from '../../packaging/Assets/ZamuVault-Holiday.svg';
import { isHolidaySeason } from '../shared/seasonal';

interface BrandMarkProps {
  size: number;
  className?: string;
}

export function BrandMark({ size, className = '' }: BrandMarkProps) {
  const showHolidayHat = isHolidaySeason(new Date());

  return (
    <span className={`relative block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <img
        src={showHolidayHat ? holidayBrandIcon : brandIcon}
        alt=""
        width={size}
        height={size}
        className="brand-icon h-full w-full"
      />
    </span>
  );
}
