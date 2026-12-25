import { ICONS, IconName as SharedIconName } from './icons.generated';
import { IconRegistryService } from './services/icon-registry/icon-registry.service';

export function registerIcons(iconRegistry: IconRegistryService) {
  for (const [name, svg] of Object.entries(ICONS)) {
    iconRegistry.registerIcon(name as SharedIconName, svg);
  }

  iconRegistry.registerIcon(
    'home',
    `
    <svg stroke-width="1.5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M17 21H7C4.79086 21 3 19.2091 3 17V10.7076C3 9.30887 3.73061 8.01175 4.92679 7.28679L9.92679 4.25649C11.2011 3.48421 12.7989 3.48421 14.0732 4.25649L19.0732 7.28679C20.2694 8.01175 21 9.30887 21 10.7076V17C21 19.2091 19.2091 21 17 21Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9 17H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
  iconRegistry.registerIcon(
    'google',
    `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" ><path d="M12.19,10.642V13.9h5.388A5.13,5.13,0,0,1,12.19,18,6,6,0,0,1,12.19,6a5.346,5.346,0,0,1,3.788,1.464l2.576-2.485A9.116,9.116,0,0,0,12.19,2.5a9.5,9.5,0,0,0,0,19c5.483,0,9.12-3.855,9.12-9.283a8.6,8.6,0,0,0-.15-1.575Z"/></svg>
    `,
  );
  iconRegistry.registerIcon(
    'apple',
    `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M7.49,22.582a4.921,4.921,0,0,1-1.139-1.054A13.94,13.94,0,0,1,5.376,20.2a12.867,12.867,0,0,1-1.631-3.331,12.525,12.525,0,0,1-.681-3.982,7.4,7.4,0,0,1,.918-3.747,5.29,5.29,0,0,1,1.924-2,5.134,5.134,0,0,1,2.6-.77,4.272,4.272,0,0,1,1.035.138c.266.073.587.192.981.339.5.192.778.311.87.339a2.162,2.162,0,0,0,.733.155,2.211,2.211,0,0,0,.591-.119c.133-.046.384-.128.742-.284.353-.128.634-.238.856-.32a7.652,7.652,0,0,1,.962-.239,4.513,4.513,0,0,1,1.052-.045,6.229,6.229,0,0,1,1.777.384,4.791,4.791,0,0,1,2.251,1.8,4.533,4.533,0,0,0-.664.5,5.6,5.6,0,0,0-1.127,1.379,4.673,4.673,0,0,0-.59,2.308,4.727,4.727,0,0,0,.77,2.62,4.881,4.881,0,0,0,1.405,1.408,3.6,3.6,0,0,0,.77.412c-.11.343-.231.678-.371,1.008a13.024,13.024,0,0,1-1.146,2.116c-.395.577-.707,1.008-.943,1.292a5.142,5.142,0,0,1-1.081,1,2.408,2.408,0,0,1-1.33.4,2.941,2.941,0,0,1-.948-.116c-.265-.087-.527-.185-.784-.3a6.41,6.41,0,0,0-.829-.312,4.159,4.159,0,0,0-1.066-.134,4.276,4.276,0,0,0-1.063.132,6.689,6.689,0,0,0-.831.3c-.385.161-.637.266-.783.312a4.081,4.081,0,0,1-.907.16,2.519,2.519,0,0,1-1.362-.412ZM13.769,5.67a3.4,3.4,0,0,1-1.807.4A3.673,3.673,0,0,1,12.209,4.2a5.048,5.048,0,0,1,.916-1.539A4.97,4.97,0,0,1,14.619,1.51a4.227,4.227,0,0,1,1.731-.5,4.166,4.166,0,0,1-.229,1.9,5.438,5.438,0,0,1-.916,1.613,4.629,4.629,0,0,1-1.453,1.154Z"/></svg>`,
  );
  iconRegistry.registerIcon(
    'zoom-in',
    `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M8 11H11M14 11H11M11 11V8M11 11V14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17 17L21 21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 11C3 15.4183 6.58172 19 11 19C13.213 19 15.2161 18.1015 16.6644 16.6493C18.1077 15.2022 19 13.2053 19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
  iconRegistry.registerIcon(
    'zoom-out',
    `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M17 17L21 21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 11C3 15.4183 6.58172 19 11 19C13.213 19 15.2161 18.1015 16.6644 16.6493C18.1077 15.2022 19 13.2053 19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M8 11L14 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
  iconRegistry.registerIcon(
    'minus-circle',
    `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M8 12H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
  iconRegistry.registerIcon(
    'plus-circle',
    `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M8 12H12M16 12H12M12 12V8M12 12V16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
  iconRegistry.registerIcon(
    'add-pin',
    `
    <svg stroke-width="1.5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M16 9.2C16 13.1765 9 20 9 20C9 20 2 13.1765 2 9.2C2 5.22355 5.13401 2 9 2C12.866 2 16 5.22355 16 9.2Z" stroke="currentColor" stroke-width="1.5"></path><path d="M9 10C9.55228 10 10 9.55228 10 9C10 8.44772 9.55228 8 9 8C8.44772 8 8 8.44772 8 9C8 9.55228 8.44772 10 9 10Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M16 19H19M22 19H19M19 19V16M19 19V22" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
  iconRegistry.registerIcon(
    'more',
    `
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><circle cx="5" cy="12" r="1.75"></circle><circle cx="12" cy="12" r="1.75"></circle><circle cx="19" cy="12" r="1.75"></circle></svg>
    `,
  );
  iconRegistry.registerIcon(
    'gps',
    `
    <svg stroke-width="1.5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" color="currentColor"><path d="M22 8.5H19.75C18.7835 8.5 18 9.2835 18 10.25V10.25C18 11.2165 18.7835 12 19.75 12H21.25C22.2165 12 23 12.7835 23 13.75V13.75C23 14.7165 22.2165 15.5 21.25 15.5H18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10.5 15.5V12.7M10.5 12.7C10.9762 12.7 12.2143 12.7 13.3571 12.7C14.0714 12.7 15.5 12.7 15.5 10.6C15.5 8.5 14.0714 8.5 13.3571 8.5L10.5 8.5V12.7Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M6.5 9.12734C5.93308 8.73191 5.24362 8.5 4.5 8.5C2.567 8.5 1 10.067 1 12C1 13.933 2.567 15.5 4.5 15.5C6.433 15.5 8 14 8 12H5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></svg>
    `,
  );
}
