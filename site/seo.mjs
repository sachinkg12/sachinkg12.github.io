export const PRIMARY_URL = 'https://www.guptasachinn.com';
export const SITE_URL = 'https://sachinkg12.github.io';

export function personSchema(d) {
  return {
    '@type': 'Person', '@id': `${PRIMARY_URL}/about#person`,
    name: d.person.name, url: `${PRIMARY_URL}/about`,
    image: `${SITE_URL}/assets/sachin-gupta.webp`,
    jobTitle: d.person.position,
    worksFor: {'@type':'Organization', name:d.person.employer},
    sameAs: [SITE_URL+'/', d.person.links.github, d.person.links.linkedin,
      d.person.links.orcid, d.person.links.scholar, d.person.links.hackernoon, d.person.links.writing],
  };
}

export function profileSchema(d) {
  const url = `${SITE_URL}/about/`;
  return {'@type':'ProfilePage', '@id':url, url, name:'About Sachin Gupta', mainEntity:personSchema(d)};
}
