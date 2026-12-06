# Resources registry

Generated 2026-12-06 15:25 UTC from Firestore project `zebron-2b49f` by `node scripts/export-resources-registry.mjs`. Do not edit by hand: change the listings (seed scripts or Admin → Resources), or `scripts/resources-left-out.json`, and run the export again.

**135 listings**: 135 published. 49 added by seed scripts, 86 by admins.

## Before adding resources

1. Run the export so this file is current, then search it for the provider's **name, website and phone**.
2. Check **Checked and left out** below: those were already researched and dropped, with the reason.
3. Put new listings in a new batch script (`scripts/seed-resources-<area>-<n>.mjs`) that calls `seedResources()` from `scripts/lib/seed-resources.mjs`. The engine skips a listing whose slug exists and **refuses** one whose name or website matches any listing in Firestore (whoever added it), unless `--allow-duplicates`. A shared phone number only prints a note, because one call centre often serves several programs.
4. After loading, run this export again and commit the updated registry.

## Listings by category

### Basic needs (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A Wider Circle | `a-wider-circle` | Organization | Washington, DC region | 301-608-3504 | awidercircle.org | 9159 Brookville Rd, Silver Spring, MD 20910 | published | 2026-11-23 | admin |
| Bread for the City | `bread-for-the-city` | Organization | Washington, DC | 202-265-2400 | breadforthecity.org | 1525 7th St NW, Washington, DC 20001 | published | 2026-11-23 | seed script |
| Greater DC Diaper Bank | `greater-dc-diaper-bank` | Program | Washington, DC, Maryland and Virginia | 202-702-4001 | greaterdcdiaperbank.org | — | published | 2026-11-23 | admin |
| So Others Might Eat (SOME) | `so-others-might-eat-some` | Organization | Washington, DC | 202-797-8806 | some.org | 71 O St NW, Washington, DC 20001 | published | 2026-11-23 | seed script |

### Bootcamps (11)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CareerWise DC | `careerwise-dc` | Program | Washington, DC | — | careerwiseusa.org/dc | — | published | 2026-11-23 | admin |
| FDM Group | `fdm-group` | Program | Nationwide: on-site client assignments (listed hubs include New York, Texas, Florida, North Carolina, Georgia, Chicago and Boston) | — | careers.fdmgroup.com | — | published | 2026-11-23 | admin |
| Howard Community College IT Apprenticeship | `howard-community-college-it-apprenticeship` | Organization | Central Maryland (Howard County and nearby) | 443-518-1000 | howardcc.edu/programs-courses/academics/apprenticeships/it-apprenticeship | 10901 Little Patuxent Pkwy, Columbia, MD 21044 | published | 2026-11-23 | admin |
| Montgomery College Cyber Workforce Accelerator | `montgomery-college-cyber-workforce-accelerator` | Organization | Maryland residents | 240-567-5000 | montgomerycollege.edu/academics/programs/cybersecurity/cyber-workforce-accelerator.html | 20200 Observation Dr, Germantown, MD 20876 | published | 2026-11-23 | admin |
| NOVA Workforce (Northern Virginia Community College) | `nova-workforce-it` | Program | Northern Virginia (FastForward pricing needs at least a year of Virginia domicile) | 703-503-6300 | nvcc.edu/workforce | — | published | 2026-11-23 | admin |
| NPower Maryland | `npower-maryland` | Program | Baltimore and Central Maryland; Cybersecurity and Cloud Computing are also listed for DC and Virginia | 443-863-7252 | npower.org/locations/Maryland | Online | published | 2026-11-23 | admin |
| Per Scholas National Capital Region | `per-scholas-national-capital-region` | Organization | National Capital Region (must live within commuting distance for campus classes) | 301-557-9200 | perscholas.org/locations/national-capital-region | 1400 Spring St, Suite 501, Silver Spring, MD 20910 | published | 2026-11-23 | admin |
| Revature | `revature` | Program | Nationwide: train remotely, then work on site at client offices (relocation required) | — | revature.com/get-hired | Online | published | 2026-11-23 | admin |
| Smoothstack | `smoothstack` | Program | Client projects with Fortune 500 companies (locations not published) | — | smoothstack.com/careers | — | published | 2026-11-23 | admin |
| Washington Tech Solutions | `washington-tech-solutions` | Organization | Washington, DC area | 1-866-648-1152 | washingtontechsolutions.com | 6301 Ivy Ln, Suite 105, Greenbelt, MD 20770 | published | 2026-11-23 | admin |
| Year Up United (National Capital Region) | `year-up-united-national-capital-region` | Program | Washington, DC metro area (must live within commuting distance) | — | yearup.org/locations/national-capital-region | — | published | 2026-11-23 | admin |

### Business & Entrepreneurship (7)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Centres de Formalités de Création d'Entreprises (CFCE) – APME | `cfce-apme-creation-entreprise` | Organization | CFCE à Yaoundé, Douala, Bamenda, Bafoussam et Garoua | +237 242 04 82 55 | apme.cm | Boulevard du Sultan Njoya, Tsinga, Yaoundé, Centre undefined | published | 2026-12-06 | seed script |
| Chambre de Commerce, d'Industrie, des Mines et de l'Artisanat (CCIMA) | `ccima-chambre-de-commerce-cameroun` | Organization | Cameroun | +237 233 42 67 87 | ccima.cm | Rue de la Chambre de Commerce, Bonanjo, Douala, Littoral undefined | published | 2026-12-06 | seed script |
| DC Small Business Development Center (Howard University) | `dc-small-business-development-center` | Program | Washington, DC | 202-806-1550 | dcsbdc.org | 2600 6th St NW, Room 128, Washington, DC 20059 | published | 2026-11-23 | seed script |
| Kiva U.S. 0% small business loans | `kiva-us-small-business-loans` | Online tool | United States (except businesses in Nevada and North Dakota) | — | kiva.org/borrow | Online | published | 2026-11-23 | seed script |
| Maryland Small Business Development Center (SBDC) | `maryland-sbdc` | Online tool | Maryland | — | marylandsbdc.org | Online | published | 2026-11-23 | admin |
| SCORE free business mentoring | `score-business-mentoring` | Online tool | Anywhere in the United States | — | score.org/find-mentor | Online | published | 2026-11-23 | admin |
| Virginia Small Business Development Center (SBDC) | `virginia-sbdc` | Program | Virginia | 703-277-7703 | virginiasbdc.org | Online | published | 2026-11-23 | seed script |

### Child care and families (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DC Child Care Subsidy Program | `dc-child-care-subsidy-program` | Program | Washington, DC | 202-727-6436 | osse.dc.gov/childcaresubsidyfaq | Online | published | 2026-11-23 | admin |
| Fairfax County Child Care Assistance and Referral (CCAR) | `fairfax-child-care-assistance-and-referral` | Organization | Fairfax County, VA | 703-449-8484 | fairfaxcounty.gov/neighborhood-community-services/ccar/applying-for-child-care-assistance | 12011 Government Center Pkwy, 8th Floor, Fairfax, VA 22035 | published | 2026-11-23 | admin |
| Maryland Child Care Scholarship Program | `maryland-child-care-scholarship` | Program | Maryland | 877-227-0125 | earlychildhood.marylandpublicschools.org/node/620 | Online | published | 2026-11-23 | admin |
| Virginia Child Care Subsidy Program | `virginia-child-care-subsidy-program` | Program | Virginia | 1-855-635-4370 | childcare.virginia.gov/families/paying-for-child-care | Online | published | 2026-11-23 | admin |

### Crisis hotlines (6)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 988 Suicide & Crisis Lifeline | `988-suicide-crisis-lifeline` | Hotline | Anywhere in the United States | 988 | 988lifeline.org | — | published | 2026-11-23 | admin |
| Crisis Text Line | `crisis-text-line` | Hotline | United States | 741741 | crisistextline.org | Online | published | 2026-11-23 | seed script |
| DC Victim Hotline | `dc-victim-hotline` | Hotline | Washington, DC | 1-844-443-5732 | dcvictim.org | — | published | 2026-11-23 | admin |
| Montgomery County 24-Hour Crisis Center | `montgomery-county-crisis-center` | Organization | Montgomery County, MD | 240-777-4000 | montgomerycountymd.gov/HHS-Program/BHCS/CrisisCentermain.html | 1301 Piccard Dr, Rockville, MD 20850 | published | 2026-11-23 | admin |
| National Domestic Violence Hotline | `national-domestic-violence-hotline` | Hotline | Anywhere in the United States | 1-800-799-7233 | thehotline.org | — | published | 2026-11-23 | admin |
| Police secours et gendarmerie : numéros d'urgence au Cameroun | `numeros-urgence-police-gendarmerie-cameroun` | Hotline | Cameroun | 117 | — | — | published | 2026-12-06 | seed script |

### Education & Language (25)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| American International School of Yaoundé (AISOY) | `american-international-school-of-yaounde` | School | Yaoundé | — | aisoy.org | — | published | 2026-12-06 | seed script |
| Campus France Cameroun | `campus-france-cameroun` | Online tool | Cameroun | — | cameroun.campusfrance.org | Online | published | 2026-12-06 | seed script |
| Carlos Rosario International Public Charter School | `carlos-rosario-school` | Program | Washington, DC (some programs open to MD and VA residents) | 202-797-4700 | carlosrosario.org | 1100 Harvard St NW, Washington, DC 20009 | published | 2026-11-23 | admin |
| Catholic University of Cameroon, Bamenda (CATUC) | `catholic-university-of-cameroon-bamenda` | School | Bamenda | +237 676 900 243 | catuc.org | Big Mankon, Bamenda, North-West undefined | published | 2026-12-06 | seed script |
| Concours ENAM : inscription en ligne | `concours-enam-inscription` | Online tool | Cameroun | — | concours.enam.cm | Online | published | 2026-12-06 | seed script |
| École Nationale Supérieure Polytechnique de Yaoundé (ENSPY) | `enspy-polytechnique-yaounde` | School | Yaoundé | — | uy1.uninet.cm/ecole-nationale-superieure-polytechnique-de-yaounde | — | published | 2026-12-06 | seed script |
| École Normale Supérieure de Yaoundé (ENS) | `ens-yaounde` | School | Yaoundé | — | uy1.uninet.cm/ecole-normale-superieure | — | published | 2026-12-06 | seed script |
| École Supérieure des Sciences et Techniques de l'Information et de la Communication (ESSTIC) | `esstic-yaounde` | School | Yaoundé | +237 242 16 08 80 | esstic.cm | — | published | 2026-12-06 | seed script |
| English Empowerment Center | `english-empowerment-center` | Program | Northern Virginia | 703-237-0866 | englishempowermentcenter.org | 2855 Annandale Rd, Falls Church, VA 22042 | published | 2026-11-23 | admin |
| Faculté de Médecine et des Sciences Biomédicales (FMSB, ex-CUSS) | `fmsb-medecine-yaounde` | School | Yaoundé | +237 222 31 12 24 | uy1.uninet.cm/faculte-de-medecine-et-des-sciences-biomedicales | B.P. 1364, Yaoundé, Centre undefined | published | 2026-12-06 | seed script |
| Institut Ucac-Icam – École d'ingénieurs | `institut-ucac-icam-douala` | School | Douala | — | ucac-icam.com | — | published | 2026-12-06 | seed script |
| Khan Academy | `khan-academy` | Online tool | Online, available everywhere | — | khanacademy.org | Online | published | 2026-11-23 | seed script |
| MINESUP : universités, instituts et concours | `minesup-enseignement-superieur` | Online tool | Cameroun | 222 22 19 07 | minesup.gov.cm | Online | published | 2026-12-06 | seed script |
| Rain Forest International School (RFIS) | `rain-forest-international-school` | School | Yaoundé | +237 677 937 162 | rfis.org | — | published | 2026-12-06 | seed script |
| Université Catholique d'Afrique Centrale (UCAC) – Institut Catholique de Yaoundé | `ucac-universite-catholique-afrique-centrale` | School | Yaoundé | +237 222 23 74 00 | ucac-icy.net | B.P. 11628, Nkolbisson, Yaoundé, Centre undefined | published | 2026-12-06 | seed script |
| Université de Douala | `universite-de-douala` | School | Douala | +237 233 40 11 28 | univ-douala.cm | B.P. 2701, Ange Raphaël, Douala, Littoral undefined | published | 2026-12-06 | seed script |
| Université de Dschang | `universite-de-dschang` | School | Dschang (antennes à Yaoundé, Maroua et Bambui) | +237 233 45 13 81 | univ-dschang.org | — | published | 2026-12-06 | seed script |
| Université de Garoua | `universite-de-garoua` | School | Garoua | +237 222 27 19 38 | univ-garoua.cm | — | published | 2026-12-06 | seed script |
| Université de Maroua | `universite-de-maroua` | School | Maroua | +237 222 29 50 46 | univ-maroua.cm | B.P. 46, campus de Kongola, Maroua, Extrême-Nord undefined | published | 2026-12-06 | seed script |
| Université de Ngaoundéré | `universite-de-ngaoundere` | School | Ngaoundéré | — | univ-ndere.cm | B.P. 454, campus de Dang, Ngaoundéré, Adamaoua undefined | published | 2026-12-06 | seed script |
| Université de Yaoundé I | `universite-de-yaounde-1` | School | Yaoundé | — | uy1.uninet.cm | — | published | 2026-12-06 | seed script |
| Université de Yaoundé II – Soa | `universite-de-yaounde-2-soa` | School | Soa et Yaoundé | +237 242 32 21 32 | site.univ-yaounde2.org | B.P. 18 Soa, Soa, Centre undefined | published | 2026-12-06 | seed script |
| University of Bamenda | `university-of-bamenda` | School | Bamenda | +237 233 366 033 | uniba.cm | P.O. Box 39, Bambili, North-West undefined | published | 2026-12-06 | seed script |
| University of Buea | `university-of-buea` | School | Buea | +237 233 32 27 60 | ubuea.cm | P.O. Box 63, Buea, South-West undefined | published | 2026-12-06 | seed script |
| Washington English Center | `washington-english-center` | Program | Washington, DC area and online | 202-387-2222 | washingtonenglish.org | 1100 G St NW, Suite 200, Washington, DC 20005 | published | 2026-11-23 | seed script |

### Employment (7)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baltimore City American Job Center (MOED) | `baltimore-american-job-center` | Organization | Baltimore City, MD | 410-396-3009 | baltimorecity.gov/moed | 850 W North Ave, Baltimore, MD 21217 | published | 2026-11-23 | admin |
| Concours administratifs du MINFOPRA | `concours-administratifs-minfopra` | Online tool | Cameroun | — | minfopra.gov.cm | Online | published | 2026-12-06 | seed script |
| DC American Job Center (DOES Headquarters) | `dc-american-job-center-headquarters` | Organization | Washington, DC | 202-724-2337 | does.dc.gov | 4058 Minnesota Ave NE, Washington, DC 20019 | published | 2026-11-23 | admin |
| Employ Prince George's: American Job Center Largo | `employ-prince-georges-largo` | Organization | Prince George's County, MD | 301-618-8425 | employpg.org | 1801 McCormick Dr, Suite 120, Largo, MD 20774 | published | 2026-11-23 | admin |
| Fonds National de l'Emploi (FNE) | `fonds-national-de-l-emploi-fne` | Organization | Cameroun | +237 222 22 51 81 | fnecm.org | Online | published | 2026-12-06 | seed script |
| Virginia Career Works: Fairfax Annandale Center | `virginia-career-works-annandale` | Organization | Northern Virginia | 703-533-5400 | fairfaxcounty.gov/familyservices/employment-and-training | 7611 Little River Turnpike, Suite 300W, Annandale, VA 22003 | published | 2026-11-23 | admin |
| WorkSource Montgomery: Wheaton American Job Center | `worksource-montgomery-wheaton` | Organization | Montgomery County, MD | 301-929-6880 | worksourcemontgomery.com | 11510 Georgia Ave, First Floor, Wheaton, MD 20902 | published | 2026-11-23 | admin |

### Food (9)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ALIVE! (Alexandria) | `alive-alexandria` | Program | City of Alexandria, VA | 703-837-9300 | alive-inc.org | — | published | 2026-11-23 | admin |
| Arlington Food Assistance Center (AFAC) | `arlington-food-assistance-center` | Organization | Arlington County, VA | 571-384-1448 | afac.org | 2708 S Nelson St, Arlington, VA 22206 | published | 2026-11-23 | admin |
| Capital Area Food Bank: Find Food and Hunger Lifeline | `capital-area-food-bank-find-food` | Online tool | DC, Montgomery and Prince George's counties (MD), Northern Virginia | 202-644-9807 | capitalareafoodbank.org/find-food-assistance | Online | published | 2026-11-23 | admin |
| DC WIC | `dc-wic` | Program | Washington, DC | 202-442-9397 | dchealth.dc.gov/service/special-supplemental-nutrition-program-women-infants-and-children-wic | — | published | 2026-11-23 | admin |
| Food for Others | `food-for-others-fairfax` | Organization | Northern Virginia | 703-207-9173 | foodforothers.org | 2938 Prosperity Ave, Fairfax, VA 22031 | published | 2026-11-23 | admin |
| Manna Food Center | `manna-food-center` | Organization | Montgomery County, MD | 301-424-1130 | mannafood.org | — | published | 2026-11-23 | admin |
| Maryland Food Bank: Find Food | `maryland-food-bank-find-food` | Online tool | Maryland, except Montgomery and Prince George's counties | — | mdfoodbank.org | Online | published | 2026-11-23 | admin |
| Maryland WIC | `maryland-wic` | Program | Maryland | 1-800-242-4942 | health.maryland.gov/phpa/wic/Pages/Home.aspx | — | published | 2026-11-23 | admin |
| Virginia WIC | `virginia-wic` | Program | Virginia | 1-888-942-3663 | vdh.virginia.gov/wic | — | published | 2026-11-23 | admin |

### Government and public services (5)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 211 Maryland | `211-maryland` | Hotline | Maryland | 211 | 211md.org | — | published | 2026-11-23 | admin |
| 211 Virginia | `211-virginia` | Hotline | Virginia | 211 | 211virginia.org | — | published | 2026-11-23 | admin |
| Carte nationale d'identité et passeport (DGSN) | `dgsn-carte-identite-passeport` | Online tool | Cameroun | 1500 | dgsn.cm | Online | published | 2026-12-06 | seed script |
| DC 211 Warmline | `dc-211-warmline` | Hotline | Washington, DC | 211 | 211warmline.dc.gov | — | published | 2026-11-23 | admin |
| DC 311 | `dc-311` | Hotline | Washington, DC | 311 | 311.dc.gov | Online | published | 2026-11-23 | seed script |

### Healthcare (10)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CCI Health Services (Silver Spring) | `cci-health-services-silver-spring` | Organization | Montgomery and Prince George's counties, MD | 240-650-0811 | cciweb.org | 8630 Fenton St, Suite 1200, Silver Spring, MD 20910 | published | 2026-11-23 | admin |
| Cover Virginia (Medicaid and FAMIS) | `cover-virginia` | Hotline | Virginia | 1-833-522-5582 | dmas.virginia.gov/for-applicants/applying-for-medicaid | — | published | 2026-11-23 | admin |
| DC Health Link (health insurance) | `dc-health-link` | Online tool | Washington, DC | 1-855-532-5465 | dchealthlink.com | Online | published | 2026-11-23 | admin |
| Health Care for the Homeless (Baltimore) | `health-care-for-the-homeless-baltimore` | Organization | Baltimore and Maryland | 410-837-5533 | hchmd.org | 421 Fallsway, Baltimore, MD 21202 | published | 2026-11-23 | admin |
| La Clínica del Pueblo (Hyattsville) | `la-clinica-del-pueblo-hyattsville` | Organization | Prince George's County, MD | 301-431-0901 | lcdp.org | 2970 Belcrest Center Dr, Suite 301, Hyattsville, MD 20782 | published | 2026-11-23 | admin |
| Lunera Health (formerly Greater Prince William Community Health Center) | `lunera-health-prince-william` | Organization | Prince William County, VA | 703-680-7950 | lunerahealth.org | 3350 Commission Ct, Woodbridge, VA 22192 | published | 2026-11-23 | admin |
| Mary's Center | `marys-center` | Organization | Washington, DC, Montgomery and Prince George's counties (MD) | 844-796-2797 | maryscenter.org | 2333 Ontario Rd NW, Washington, DC 20009 | published | 2026-11-23 | admin |
| Maryland Health Connection (Medicaid and health plans) | `maryland-health-connection` | Online tool | Maryland | 1-855-642-8572 | marylandhealthconnection.gov | Online | published | 2026-11-23 | admin |
| Neighborhood Health | `neighborhood-health-virginia` | Organization | Alexandria, Arlington and Fairfax County, VA | 703-535-5568 | neighborhoodhealthva.org | — | published | 2026-11-23 | admin |
| Unity Health Care | `unity-health-care` | Organization | Washington, DC | 202-469-4699 | unityhealthcare.org | — | published | 2026-11-23 | admin |

### Housing (6)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Alexandria Homeless Services Assessment Center (HSAC) | `alexandria-homeless-services-assessment-center` | Organization | City of Alexandria, VA | 703-746-5700 | alexandriava.gov | 4850 Mark Center Dr, 5th Floor, Alexandria, VA 22311 | published | 2026-11-23 | admin |
| Arlington Housing Crisis Hotline | `arlington-housing-crisis-hotline` | Hotline | Arlington County, VA | 703-228-1010 | arlingtonva.us/Government/Departments/DHS/Public-Assistance/Homelessness | — | published | 2026-11-23 | admin |
| Baltimore City Shelter Hotline | `baltimore-city-shelter-hotline` | Hotline | Baltimore City, MD | 443-984-9540 | baltimorecity.gov/homeless/shelter-resources-housing-assistance | — | published | 2026-11-23 | admin |
| DC Shelter Hotline | `dc-shelter-hotline` | Hotline | Washington, DC | 202-399-7093 | dhs.dc.gov/service/homeless-services | — | published | 2026-11-23 | admin |
| Housing Counseling Services | `housing-counseling-services-dc` | Organization | Washington, DC area | 202-667-7006 | housingetc.org | 2410 17th St NW, Suite 100, Washington, DC 20009 | published | 2026-11-23 | admin |
| Prince George's County Homeless Hotline | `prince-georges-homeless-hotline` | Hotline | Prince George's County, MD | 1-888-731-0999 | princegeorgescountymd.gov/1672/Emergency-Shelter | — | published | 2026-11-23 | admin |

### Immigration & Legal (5)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ayuda | `ayuda` | Program | Washington, DC, Maryland and Virginia | 202-387-4848 | ayuda.com | — | published | 2026-11-23 | admin |
| Commission des Droits de l'Homme du Cameroun (CDHC) | `commission-droits-de-l-homme-cameroun` | Organization | Cameroun | +237 242 22 61 17 | cdhc.cm | 864, Avenue Winston Churchill, Hippodrome, Yaoundé, Centre undefined | published | 2026-12-06 | seed script |
| Legal Aid DC | `legal-aid-dc` | Organization | Washington, DC | 202-628-1161 | legalaiddc.org | 1331 H St NW, Suite 350, Washington, DC 20005 | published | 2026-11-23 | admin |
| Legal Services of Northern Virginia | `legal-services-northern-virginia` | Program | Northern Virginia | 703-778-6800 | lsnv.org | — | published | 2026-11-23 | admin |
| Maryland Legal Aid | `maryland-legal-aid` | Program | Maryland | 410-951-7750 | mdlab.org | — | published | 2026-11-23 | admin |

### Mental health (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DC Access HelpLine (Department of Behavioral Health) | `dc-access-helpline` | Hotline | Washington, DC | 1-888-793-4357 | dbh.dc.gov/service/access-helpline | — | published | 2026-11-23 | admin |
| EveryMind Montgomery County Hotline | `everymind-montgomery-hotline` | Hotline | Montgomery County, MD | 301-738-2255 | every-mind.org | — | published | 2026-11-23 | admin |
| Fairfax-Falls Church Community Services Board (CSB) | `fairfax-falls-church-csb` | Organization | Fairfax County, City of Fairfax and City of Falls Church, VA | 703-383-8500 | fairfaxcounty.gov/community-services-board | — | published | 2026-11-23 | admin |
| NAMI Maryland HelpLine | `nami-maryland-helpline` | Hotline | Maryland | 1-877-878-2371 | namimd.org | — | published | 2026-11-23 | seed script |

### Money and taxes (6)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CASH Campaign of Maryland | `cash-campaign-of-maryland` | Program | Maryland | 410-528-8006 | cashmd.org | — | published | 2026-11-23 | admin |
| DC public benefits: SNAP, TANF and Medicaid (District Direct) | `dc-public-benefits-district-direct` | Online tool | Washington, DC | 202-727-5355 | dhs.dc.gov/page/apply-benefits | Online | published | 2026-11-23 | admin |
| Direction Générale des Impôts (DGI) : NIU et impôts en ligne | `dgi-impots-cameroun-niu` | Online tool | Cameroun | 8200 | impots.cm | Online | published | 2026-12-06 | seed script |
| IRS Free Tax Help (VITA and TCE) | `irs-vita-free-tax-help` | Online tool | Anywhere in the United States | 800-906-9887 | irs.gov/individuals/free-tax-return-preparation-for-qualifying-taxpayers | Online | published | 2026-11-23 | admin |
| Maryland benefits: SNAP, cash assistance and Medical Assistance | `maryland-benefits-snap-tca-medical-assistance` | Online tool | Maryland | 1-800-332-6347 | dhs.maryland.gov | Online | published | 2026-11-23 | admin |
| Virginia CommonHelp: SNAP, TANF, Medicaid and more | `virginia-commonhelp-benefits` | Online tool | Virginia | 1-855-635-4370 | dss.virginia.gov/relief/tanf/apply | Online | published | 2026-11-23 | admin |

### Older adults (5)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Arlington County Aging and Disability Services | `arlington-aging-disability-services` | Organization | Arlington County, VA | 703-228-1700 | arlingtonva.us/Government/Departments/DHS/Aging-Disability | 2100 Washington Blvd, 4th Floor, Arlington, VA 22204 | published | 2026-11-23 | seed script |
| DC Department of Aging and Community Living (DACL) | `dc-department-of-aging-and-community-living` | Organization | Washington, DC | 202-724-5626 | dacl.dc.gov | 500 K St NE, Washington, DC 20002 | published | 2026-11-23 | admin |
| Fairfax Area Agency on Aging: Aging, Disability & Caregiver Resources Line | `fairfax-aging-disability-caregiver-line` | Hotline | Fairfax County, City of Fairfax and City of Falls Church, VA | 703-324-7948 | fairfaxcounty.gov/familyservices/older-adults | — | published | 2026-11-23 | admin |
| Iona Senior Services Helpline | `iona-senior-services-helpline` | Hotline | Washington, DC region | 202-895-9448 | iona.org/get-help | — | published | 2026-11-23 | seed script |
| Maryland Access Point (Maryland Department of Aging) | `maryland-access-point` | Hotline | Maryland | 1-800-243-3425 | aging.maryland.gov/Pages/maryland-access-point.aspx | — | published | 2026-11-23 | admin |

### Re-entry (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DC Mayor's Office on Returning Citizen Affairs (MORCA) | `dc-mayors-office-returning-citizen-affairs` | Organization | Washington, DC | 202-715-7670 | communityaffairs.dc.gov/morca | 2100 Martin Luther King Jr Ave SE, Suite 100, Washington, DC 20020 | published | 2026-11-23 | admin |
| Free Minds Book Club & Writing Workshop | `free-minds-book-club` | Program | Washington, DC | 202-758-0829 | freemindsbookclub.org | — | published | 2026-11-23 | seed script |
| Friends of Guest House (women's reentry) | `friends-of-guest-house` | Program | Northern Virginia | 703-549-8072 | friendsofguesthouse.org | 1 E Luray Ave, Alexandria, VA 22301 | published | 2026-11-23 | seed script |
| OAR (Offender Aid and Restoration) of Arlington | `oar-arlington` | Program | Arlington, Alexandria and Falls Church, VA | 703-745-5441 | oaronline.org | 1400 N Uhle St, Suite 704, Arlington, VA 22201 | published | 2026-11-23 | admin |

### Substance use (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CarePoint Response (formerly Baltimore Crisis Response) | `carepoint-response-baltimore` | Hotline | Baltimore City and Central Maryland | 410-433-5255 | bcresponse.org | — | published | 2026-11-23 | admin |
| Montgomery County Access to Behavioral Health Services | `montgomery-access-to-behavioral-health` | Hotline | Montgomery County, MD | 240-777-1770 | montgomerycountymd.gov/hhs-program/bhcs/bhcsaccbehavhealthsvcs-p239.html | — | published | 2026-11-23 | admin |
| Prince George's County Local Behavioral Health Authority | `prince-georges-behavioral-health-authority` | Hotline | Prince George's County, MD | 301-856-9500 | princegeorgescountymd.gov/departments-offices/health/local-behavioral-health-authority-lbha | — | published | 2026-11-23 | admin |
| SAMHSA National Helpline | `samhsa-national-helpline` | Hotline | Anywhere in the United States | 1-800-662-4357 | samhsa.gov/find-help/helplines/national-helpline | — | published | 2026-11-23 | admin |

### Transportation (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Capital Bikeshare for All ($5 a year) | `capital-bikeshare-for-all` | Program | DC; Arlington, Alexandria, Fairfax County, Falls Church and Fairfax City, VA; Montgomery and Prince George's counties, MD | — | capitalbikeshare.com/pricing/for-all | Online | published | 2026-11-23 | seed script |
| Kids Ride Free (DC students) | `dc-kids-ride-free` | Program | Washington, DC | 202-673-1740 | ddot.dc.gov/page/kids-ride-free-program | — | published | 2026-11-23 | seed script |
| Metro Lift reduced fares (SNAP) | `metro-lift-reduced-fares` | Online tool | Washington, DC, Maryland and Virginia | — | wmata.com/fares/Reduced-Fare-Programs/MetroLift | Online | published | 2026-11-23 | admin |
| MetroAccess paratransit | `metroaccess-paratransit` | Program | Washington, DC, Maryland and Virginia (Metro service area) | 202-962-2700 | wmata.com/ride/accessibility/metro-access/registering-for-metroaccess.html | 655 Virginia Ave SW, Washington, DC 20024 | published | 2026-11-23 | admin |

### Utility assistance (4)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DC Energy Assistance (LIHEAP and Utility Discount Program) | `dc-energy-assistance` | Program | Washington, DC | 202-535-2600 | doee.dc.gov/service/energy-assistance | — | published | 2026-11-23 | admin |
| Lifeline phone and internet discount | `lifeline-phone-internet-discount` | Program | United States (Oregon and Texas run their own Lifeline sign-up) | 1-800-234-9473 | lifelinesupport.org | Online | published | 2026-11-23 | seed script |
| Maryland Office of Home Energy Programs (OHEP) | `maryland-office-of-home-energy-programs` | Program | Maryland | 1-800-332-6347 | dhs.maryland.gov/office-of-home-energy-programs | — | published | 2026-11-23 | admin |
| Virginia Energy Assistance Program | `virginia-energy-assistance-program` | Program | Virginia | 1-855-635-4370 | dss.virginia.gov/benefit/ea | — | published | 2026-11-23 | admin |

### Youth programs (5)

| Name | Slug | Type | Area served | Phone | Website | Address | Status | Verified | Added by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Boys & Girls Clubs of Greater Washington | `boys-girls-clubs-greater-washington` | Program | Washington, DC; Maryland (Germantown and Drew-Freeman); Northern Virginia; online | 202-540-2300 | bgcgw.org | — | published | 2026-11-23 | seed script |
| Code in the Schools (Baltimore) | `code-in-the-schools` | Program | Baltimore City, MD | 410-982-0706 | codeintheschools.org | 21 E North Ave, 2nd Floor, Baltimore, MD 21202 | published | 2026-11-23 | seed script |
| Identity, Inc. | `identity-inc` | Program | Montgomery County, MD | — | identity-youth.org | — | published | 2026-11-23 | admin |
| Latin American Youth Center (LAYC) | `latin-american-youth-center` | Program | Washington, DC, Montgomery and Prince George's counties (MD) | 202-319-2225 | layc-dc.org | 1419 Columbia Rd NW, Washington, DC 20009 | published | 2026-11-23 | admin |
| Marion Barry Summer Youth Employment Program (MBSYEP) | `marion-barry-summer-youth-employment-program` | Program | Washington, DC | 202-698-3492 | summerjobs.dc.gov/page/mbsyep | 4058 Minnesota Ave NE, 2nd Floor, Washington, DC 20019 | published | 2026-11-23 | seed script |

## Possible duplicates already in the directory

None found (no two listings share a name or website).

## Checked and left out

Researched but not added. Don't research these again unless the reason no longer applies; remove an entry from `scripts/resources-left-out.json` when the provider is added.

| Provider | Area | Why it was left out | Checked |
| --- | --- | --- | --- |
| Literacy Council of Montgomery County | Montgomery County, MD | Its old web address (literacycouncilmcmd.org) now shows unrelated spam content; no current official page found. | 2026-11-23 |
| Fairfax County Coordinated Services Planning (CSP) | Fairfax County, VA | Official county page could not be loaded to confirm phone and hours. | 2026-11-23 |
| Virginia Career Works: Prince William Center | Prince William County, VA | Address and phone found only on third-party sites, not on an official page. | 2026-11-23 |
| Greater Baden Medical Services (Prince George's County centers) | Prince George's County, MD | Its website lists only Southern Maryland (Charles and St. Mary's) centers, so no Prince George's site could be confirmed. | 2026-11-23 |
| Latino Economic Development Center (LEDC) | DC and Maryland | Website did not load to confirm offices and phone. | 2026-11-23 |
| Byte Back | Washington, DC and Baltimore | Its website could not be read and no current program details, dates or eligibility were found on an official page; older pages describe free CompTIA A+ and digital literacy classes. | 2026-11-23 |
| Generation USA (Generation JobSprint) | Online; DC-area applicants prioritized | Not a tech bootcamp: its only open program is JobSprint, a free 3-week online job-search course with no start dates published. Its former free IT Support Specialist program is no longer listed. Could fit Employment once dates are published. | 2026-11-23 |
| ChooseU (formerly Generation USA) | Guilford County, NC; Dallas-Fort Worth, TX | Independent of Generation since 2024; runs manufacturing technician pathways, not tech training, and nothing in DC, Maryland or Virginia. | 2026-11-23 |
| mthree (Wiley Edge) Graduate Programme | U.S. (New York office) | Hire-train-deploy program, but its U.S. careers page doesn't state training length, pay, commitment, relocation or eligibility. | 2026-11-23 |
| SkillStorm | U.S. | Hire-train-deploy program for emerging engineers, but its careers page doesn't state whether training is paid, its length, the commitment or locations. | 2026-11-23 |
| Genesis10 Dev10 | U.S. | Hire-train-deploy program (reported two-year client commitments), but its website could not be read to confirm terms. | 2026-11-23 |
| Montgomery College TechMAP | Montgomery County, MD | Its page says it is no longer accepting applicants; Montgomery College's Cyber Workforce Accelerator is listed instead. | 2026-11-23 |
| Apprenticeship DC (DC Department of Employment Services) | Washington, DC | A directory of registered apprenticeship sponsors, not a training program with its own application; individual sponsors would need checking one by one. | 2026-11-23 |
| Maryland Workforce Association: Cybersecurity Support Technician Registered Apprenticeship | Maryland | Found only in news coverage; no official page with how to apply. | 2026-11-23 |
| Living Classrooms Foundation workforce development | Baltimore, MD and Washington, DC | Its workforce pages name no programs, eligibility or dates; the application page is only an embedded form. | 2026-12-05 |
| Martha's Table | Washington, DC | Its website is behind a bot check, so services, hours and phone could not be confirmed on an official page. | 2026-12-05 |
| Goodwill of Greater Washington job training | Washington, DC region | Its education and training page returns 404; no current job-training program is described on its site. | 2026-12-05 |
