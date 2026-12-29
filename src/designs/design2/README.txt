SHARMA DEVELOPERS — DESIGN 2 (LUXURY PREMIUM)

Files in this package:
- Home.jsx                       Luxury Premium homepage
- Design2.css                    Luxury Premium homepage styles
- ProjectDetails.jsx             Luxury Premium property details page
- Design2ProjectDetails.css      Luxury Premium property details styles

Install folder:
web/src/designs/design2/

Copy all four JSX/CSS files into that folder. Keep the existing files in:
web/src/pages/public/Home.jsx
web/src/pages/public/ProjectDetails.jsx

Do not replace or delete the existing Design 1 pages.

Shared backend integrations preserved:
- getProjects() and getSettings()
- GET /api/projects/:id
- POST /api/inquiries
- createSiteVisitRequest() -> POST /api/site-visits
- Cloudinary project image URLs
- Project specifications, amenities, floor plans and brochure URLs
- Google Maps links/embed, company contact and WhatsApp link

Important:
This package contains Design 2 page components only. The main App.jsx route selector still needs to be wired so the selected activeDesign controls which homepage and property-details component renders. Until that routing step is completed, the public website will continue to use Design 1.
