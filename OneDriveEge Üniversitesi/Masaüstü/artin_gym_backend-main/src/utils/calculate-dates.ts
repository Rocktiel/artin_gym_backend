import { PackageDurationType } from 'src/common/enums/Package.enum';

/**
 * Paket süresine göre başlangıç ve bitiş tarihlerini hesaplar.
 */
export const calculateMembershipDates = (
  durationValue: number,
  durationType: PackageDurationType,
) => {
  const startAt = new Date();
  const endAt = new Date();

  switch (durationType) {
    case PackageDurationType.MONTH:
      endAt.setMonth(startAt.getMonth() + durationValue);
      break;
    case PackageDurationType.DAY:
      endAt.setDate(startAt.getDate() + durationValue);
      break;
    case PackageDurationType.YEAR:
      endAt.setFullYear(startAt.getFullYear() + durationValue);
      break;
    default:
      // Varsayılan olarak 1 ay ekle (Hata payı bırakmamak için)
      endAt.setMonth(startAt.getMonth() + 1);
  }

  return { startAt, endAt };
};
