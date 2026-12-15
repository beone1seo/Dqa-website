import logo from '../../assets/brand/dqa-symbol-white-orange.png';

/** DQA logo + name + tagline, used in the page headers. */
export function BrandLockup() {
  return (
    <div className="brand-lockup">
      <span className="brand-lockup__mark">
        <img src={logo} alt="شعار دقة للحلول المالية والمراجعة" width={26} height={26} />
      </span>
      <span className="brand-lockup__text">
        <span className="brand-lockup__name">
          دقة <span className="text-brand brand-lockup__latin">DQA</span>
        </span>
        <span className="brand-lockup__tagline">للحلول المالية والمراجعة</span>
      </span>
    </div>
  );
}
