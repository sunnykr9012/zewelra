# Footer Pages Fix

Footer routes are active for FAQ, Shipping Policy, Returns & Exchange, Track Your Order, Jewellery Care, Size Guide, Our Story, Careers, Blog, Press, Terms & Conditions and Privacy Policy. Existing About Us and Contact Us pages are preserved.

Fixed a runtime/build issue in SupportPages.jsx: Careers referenced an undefined `BriefcaseBusiness` icon. It now uses the already imported `Briefcase` icon. No footer UI/layout/theme was changed.
