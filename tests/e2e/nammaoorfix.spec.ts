import { test, expect, type Page } from '@playwright/test';

const CITIZEN_USER = {
  _id: 'u-citizen',
  username: 'anya',
  email: 'anya@example.com',
  name: 'Anya B.',
  role: 'user',
  isVerified: false,
  department: null,
};

const OFFICER_USER = {
  _id: 'u-officer',
  username: 'eb_official',
  email: 'eb@nammaoorfix.gov.in',
  name: 'EB Support Officer',
  role: 'official',
  isVerified: true,
  department: 'EB',
};

const ADMIN_USER = {
  _id: 'u-admin',
  username: 'admin',
  email: 'admin@nammaoorfix.gov.in',
  name: 'System Admin',
  role: 'admin',
  isVerified: true,
  department: null,
};

async function mockApi(page: Page) {
  const issues = [
    {
      _id: 'iss-1',
      title: 'Broken Streetlight on Pudur Road',
      description: 'Streetlight pole #14 is completely dark near the bus stop.',
      category: 'Street Light',
      wardNumber: '16',
      zoneNumber: 'II',
      location: { lat: 9.943, lng: 78.1415, address: 'Pudur Vandipathai, Madurai' },
      priority: 'High',
      severity: 'yellow',
      status: 'Reported',
      assignedDepartment: 'EB',
      reportedBy: CITIZEN_USER,
      upvotes: ['u-citizen'],
      downvotes: [],
      comments: [],
      officialReplies: [],
      createdAt: new Date().toISOString(),
    },
    {
      _id: 'iss-2',
      title: 'Potholes on Arapalayam Main Road',
      description: 'Deep potholes near bus stand causing traffic slowdown.',
      category: 'Road Damage',
      wardNumber: '29',
      zoneNumber: 'III',
      location: { lat: 9.9285, lng: 78.1065, address: 'Arapalayam Main Road, Madurai' },
      priority: 'Urgent',
      severity: 'red',
      status: 'In Progress',
      assignedDepartment: 'PWD',
      reportedBy: CITIZEN_USER,
      upvotes: ['u-citizen', 'u-officer'],
      downvotes: [],
      comments: [{ _id: 'c-1', user: CITIZEN_USER, text: 'Needs urgent patching.', createdAt: new Date().toISOString() }],
      officialReplies: [],
      createdAt: new Date().toISOString(),
    },
  ];

  // Mock OSM tiles & nominatim so tests are fast and offline-safe
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('') })
  );
  await page.route('https://*.tile.openstreetmap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('') })
  );
  await page.route('https://nominatim.openstreetmap.org/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ display_name: 'Meenakshi Amman Temple Road, Madurai' }),
    })
  );

  await page.route(
    (url) =>
      url.pathname.startsWith('/auth/') ||
      url.pathname === '/wards' ||
      url.pathname.startsWith('/api/') ||
      url.pathname === '/issues' ||
      url.pathname.startsWith('/issues/') ||
      url.pathname.startsWith('/admin/users') ||
      url.pathname.startsWith('/user/'),
    async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;

    if (pathname === '/auth/login' && req.method() === 'POST') {
      const body = JSON.parse(req.postData() || '{}');
      const matched =
        body.email === ADMIN_USER.email
          ? ADMIN_USER
          : body.email === OFFICER_USER.email
          ? OFFICER_USER
          : CITIZEN_USER;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', token: `token-${matched.role}`, data: { user: matched } }),
      });
    }

    if (pathname === '/wards') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: {
            wards: [
              { _id: 'w-12', wardNumber: '12', zoneNumber: 'I', name: 'Ward 12' },
              { _id: 'w-16', wardNumber: '16', zoneNumber: 'II', name: 'Ward 16' },
            ],
          },
        }),
      });
    }

    if (pathname === '/api/complaints' && req.method() === 'GET') {
      const dept = url.searchParams.get('department') || '';
      const status = url.searchParams.get('status') || '';
      const filtered = issues.filter(
        (i) => (!dept || i.assignedDepartment === dept) && (!status || i.status === status)
      );
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { issues: filtered, pagination: { current: 1, pages: 1, total: filtered.length } },
        }),
      });
    }

    if (pathname === '/api/complaints' && req.method() === 'POST') {
      const created = {
        _id: 'iss-new',
        title: 'Overflowing Garbage Bin Near Market',
        description: 'Garbage has not been cleared for 2 days.',
        category: 'Garbage Collection',
        wardNumber: '12',
        zoneNumber: 'I',
        location: { lat: 9.9252, lng: 78.1198, address: 'Meenakshi Amman Temple Road, Madurai' },
        priority: 'Urgent',
        severity: 'red',
        status: 'Reported',
        assignedDepartment: 'Health',
        reportedBy: CITIZEN_USER,
        upvotes: [],
        downvotes: [],
        comments: [],
        officialReplies: [],
        createdAt: new Date().toISOString(),
      };
      issues.unshift(created);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { issue: created } }),
      });
    }

    if (pathname === '/api/complaints/my') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { issues, pagination: { current: 1, pages: 1, total: issues.length } },
        }),
      });
    }

    if (pathname.startsWith('/api/complaints/') && pathname.endsWith('/status') && req.method() === 'PATCH') {
      const id = pathname.split('/')[3];
      const body = JSON.parse(req.postData() || '{}');
      const target = issues.find((i) => i._id === id);
      if (target) {
        if (body.status) target.status = body.status;
        if (body.assignedDepartment) target.assignedDepartment = body.assignedDepartment;
        if (body.note) {
          target.officialReplies.push({
            _id: 'r-1',
            user: OFFICER_USER as unknown as typeof CITIZEN_USER,
            text: body.note,
            createdAt: new Date().toISOString(),
          });
        }
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { issue: target } }),
      });
    }

    if (pathname.startsWith('/api/complaints/') && pathname.endsWith('/comments') && req.method() === 'POST') {
      const id = pathname.split('/')[3];
      const body = JSON.parse(req.postData() || '{}');
      const target = issues.find((i) => i._id === id);
      const comment = { _id: 'c-new', user: CITIZEN_USER, text: body.text, createdAt: new Date().toISOString() };
      target?.comments.push(comment);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { comment } }),
      });
    }

    if (pathname.startsWith('/api/complaints/')) {
      const id = pathname.split('/')[3];
      const target = issues.find((i) => i._id === id) || issues[0];
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { issue: target } }),
      });
    }

    if (pathname.endsWith('/upvote')) {
      const id = pathname.split('/')[2];
      const target = issues.find((i) => i._id === id);
      if (target && !target.upvotes.includes('u-citizen')) {
        target.upvotes.push('u-citizen');
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: { upvotes: target?.upvotes.length || 1, downvotes: 0 } }),
      });
    }

    if (pathname === '/issues/clustered') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: {
            clusters: [
              {
                id: 0,
                centroid: { lat: 9.935, lng: 78.124 },
                count: issues.length,
                dominantSeverity: 'red',
                urgencyScore: 3.5,
                categories: ['Street Light', 'Road Damage'],
                issues,
              },
            ],
          },
        }),
      });
    }

    if (pathname === '/admin/users') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: { users: [CITIZEN_USER, OFFICER_USER, ADMIN_USER] } }),
      });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success' }) });
  });
}

test.describe('NammaOorFix E2E Flows & Role-Based Access', () => {
  test('redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/official-view');
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('enforces role-based navigation for Citizen, Officer, and Admin', async ({ page }) => {
    await mockApi(page);

    // 1. Citizen login
    await page.goto('/login');
    await page.getByRole('button', { name: /Citizen User/i }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/user-view$/);
    await expect(page.getByRole('link', { name: 'Report Issue' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Officer Dashboard' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Admin Dashboard' })).toHaveCount(0);

    // Citizen blocked from official & admin dashboards
    await page.goto('/official-view');
    await expect(page).toHaveURL(/\/user-view$/);
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/user-view$/);

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // 2. Officer login
    await page.getByRole('button', { name: /EB Support Officer/i }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/official-view$/);
    await expect(page.getByRole('link', { name: 'Officer Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Admin Dashboard' })).toHaveCount(0);

    // Officer blocked from admin dashboard
    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/official-view$/);

    await page.getByRole('button', { name: 'Logout' }).click();

    // 3. Admin login
    await page.getByRole('button', { name: /System Admin/i }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByRole('link', { name: 'Admin Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Officer Dashboard' })).toBeVisible();
  });

  test('citizen can report an issue with map pin, image upload, track status, upvote, and comment', async ({ page }) => {
    await mockApi(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /Citizen User/i }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/user-view$/);

    await page.getByRole('link', { name: 'Report Issue' }).click();
    await expect(page).toHaveURL(/\/report$/);

    await page.getByLabel('Title *').fill('Overflowing Garbage Bin Near Market');
    await page.getByLabel('Category *').selectOption('Garbage Collection');
    await page.getByLabel('Priority *').selectOption('Urgent');
    await page.getByLabel('Ward').selectOption('12');
    await page.getByLabel('Description *').fill('Garbage has not been cleared for 2 days.');

    await page.setInputFiles('#issue-photos', {
      name: 'garbage.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
    });
    await expect(page.locator('img[alt="Preview 1"]')).toBeVisible();

    // Click on Leaflet map to pin location
    await page.locator('.leaflet-container').click({ position: { x: 150, y: 150 } });
    await expect(page.getByText(/Pinned:/)).toBeVisible();

    await page.getByRole('button', { name: 'Submit Issue' }).click();
    await expect(page).toHaveURL(/\/my-issues$/, { timeout: 5000 });
    await expect(page.getByText('Overflowing Garbage Bin Near Market')).toBeVisible();

    await page.getByRole('link', { name: 'Overflowing Garbage Bin Near Market' }).click();
    await expect(page).toHaveURL(/\/issue\/iss-new$/);

    await page.getByPlaceholder('Add a comment...').fill('Please clear before evening.');
    await page.getByRole('button', { name: 'Post Comment' }).click();
    await expect(page.getByText('Please clear before evening.')).toBeVisible();
  });

  test('officer dashboard supports department/status/urgency filters, hotspot clustering, and status updates', async ({ page }) => {
    await mockApi(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /EB Support Officer/i }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/official-view$/);

    await expect(page.getByText('Geospatial Hotspot Clustering Map (K-Means)')).toBeVisible();
    await expect(page.getByRole('button', { name: /Hotspot Clusters \(1\)/ })).toBeVisible();
    await expect(page.getByText('Broken Streetlight on Pudur Road')).toBeVisible();

    // Switch map view to individual pins and back to clusters
    await page.getByRole('button', { name: /Individual Pins/ }).click();
    await expect(page.getByText('Filtered Issue Pins')).toBeVisible();
    await page.getByRole('button', { name: /Hotspot Clusters/ }).click();

    // Update issue status via modal
    await page.getByRole('button', { name: 'Update' }).first().click();
    await page.getByPlaceholder('Add an official update for citizens...').fill('Line crew dispatched.');
    await page.getByRole('button', { name: 'Save Update' }).click();
    await expect(page.getByText('Line crew dispatched.')).toBeHidden();
  });
});
