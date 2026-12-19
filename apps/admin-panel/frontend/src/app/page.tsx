'use client';

import { FormEvent, useState } from 'react';
import {
  hasPermission,
  Permission,
  type AuthenticatedPrincipal,
} from '@kid-t/shared';
import {
  adminApi,
  type AuditEventRecord,
  type ChildRecord,
  type DriverRecord,
  type IncidentRecord,
  type JourneyRecord,
  type OrganizationMember,
  type OrganizationSummary,
  type RouteRecord,
  type VehicleRecord,
} from '@/lib/api-client';

type TabKey =
  | 'overview'
  | 'children'
  | 'drivers'
  | 'fleet'
  | 'journeys'
  | 'incidents'
  | 'audit';

export default function AdminHomePage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organizationSlug, setOrganizationSlug] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [principal, setPrincipal] = useState<AuthenticatedPrincipal | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const [organization, setOrganization] = useState<OrganizationSummary | null>(null);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverRecord[]>([]);
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard(token: string, me: AuthenticatedPrincipal) {
    const [
      orgData,
      memberData,
      childData,
      driverData,
      vehicleData,
      routeData,
      journeyData,
      incidentData,
      auditData,
    ] = await Promise.all([
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.getOrganization(token)
        : Promise.resolve(null),
      hasPermission(me.role, Permission.USER_READ)
        ? adminApi.listMembers(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.CHILD_READ)
        ? adminApi.listChildren(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listDrivers(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listVehicles(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listRoutes(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listJourneys(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.ORG_READ)
        ? adminApi.listIncidents(token)
        : Promise.resolve([]),
      hasPermission(me.role, Permission.AUDIT_READ)
        ? adminApi.listAuditEvents(token, 25)
        : Promise.resolve([]),
    ]);

    setOrganization(orgData);
    setMembers(memberData);
    setChildren(childData);
    setDrivers(driverData);
    setVehicles(vehicleData);
    setRoutes(routeData);
    setJourneys(journeyData);
    setIncidents(incidentData);
    setAuditEvents(auditData);
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const auth = await adminApi.login(
        email,
        password,
        organizationSlug.trim() || undefined,
      );
      setAccessToken(auth.accessToken);
      const me = await adminApi.me(auth.accessToken);
      setPrincipal(me);
      await loadDashboard(auth.accessToken, me);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePublishJourney(journeyId: string) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.publishJourney(accessToken, journeyId);
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish journey.');
    }
  }

  async function handleUpdateIncident(
    incidentId: string,
    status: 'ACKNOWLEDGED' | 'RESOLVED',
  ) {
    if (!accessToken || !principal) return;
    setError(null);
    try {
      await adminApi.updateIncident(
        accessToken,
        incidentId,
        status,
        status === 'RESOLVED' ? 'Reviewed and resolved via Admin Panel.' : undefined,
      );
      await loadDashboard(accessToken, principal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update incident.');
    }
  }

  async function handleSignOut() {
    if (accessToken) {
      try {
        await adminApi.logout(accessToken);
      } catch {
        // ignore expired session on sign-out
      }
    }
    setAccessToken(null);
    setPrincipal(null);
    setOrganization(null);
    setMembers([]);
    setChildren([]);
    setDrivers([]);
    setVehicles([]);
    setRoutes([]);
    setJourneys([]);
    setAuditEvents([]);
  }

  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: 'overview', label: 'Overview & Members', count: members.length },
    { key: 'children', label: 'Children & Guardians', count: children.length },
    { key: 'drivers', label: 'Drivers & Verification', count: drivers.length },
    { key: 'fleet', label: 'Fleet & Routes', count: vehicles.length + routes.length },
    { key: 'journeys', label: 'Journeys', count: journeys.length },
    { key: 'incidents', label: 'Incidents', count: incidents.length },
    { key: 'audit', label: 'Audit Log', count: auditEvents.length },
  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          {/* Approved Kid T logo — rendered unmodified */}
          <img
            src="/kid-t-logo.svg"
            alt="Kid T logo"
            className="h-10 w-10 rounded"
          />
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Kid T — Admin / School Panel
            </h1>
            <p className="text-xs text-slate-500">
              Trust. Tracking. Transport. (Core Transport Operations)
            </p>
          </div>
        </div>
        {principal && (
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!principal ? (
        <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold text-slate-900">
            Authorized Staff Sign In
          </h2>
          <p className="mb-5 text-sm text-slate-500">
            All access is scoped to your verified organization role and audited.
          </p>
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@demo-school-alpha.example"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-green focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-green focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="orgSlug"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Organization slug (optional)
              </label>
              <input
                id="orgSlug"
                type="text"
                value={organizationSlug}
                onChange={(e) => setOrganizationSlug(e.target.value)}
                placeholder="demo-school-alpha"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-green focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-brand-green px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </section>
      ) : (
        <div className="space-y-6">
          <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === tab.key
                    ? 'bg-brand-green text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span className="ml-1.5 rounded-full bg-black/10 px-1.5 py-0.5 text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-2 text-base font-semibold text-slate-900">
                  Session & Organization Scope
                </h2>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Organization</dt>
                    <dd className="font-medium text-slate-900">
                      {organization?.name ?? principal.organizationId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Role</dt>
                    <dd className="font-medium text-slate-900">{principal.role}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Permissions</dt>
                    <dd className="font-mono text-xs text-slate-700">
                      {principal.permissions.join(', ')}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  Organization Members ({members.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Role</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {members.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2 pr-4 font-medium text-slate-900">
                            {m.user.displayName}
                          </td>
                          <td className="py-2 pr-4 font-mono text-xs">{m.role}</td>
                          <td className="py-2 text-xs">{m.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'children' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Children & Verified Guardian Links ({children.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Code</th>
                      <th className="py-2 pr-4">Full Name</th>
                      <th className="py-2 pr-4">Grade / Group</th>
                      <th className="py-2">Guardian Links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {children.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 pr-4 font-mono text-xs">{c.displayCode}</td>
                        <td className="py-2 pr-4 font-medium">{c.fullName}</td>
                        <td className="py-2 pr-4 text-xs text-slate-600">
                          {c.gradeOrGroup ?? '—'}
                        </td>
                        <td className="py-2 text-xs">
                          {c.guardianLinks.length === 0
                            ? 'None (blocked from journeys)'
                            : c.guardianLinks
                                .map((l) => `${l.relationship} (${l.status})`)
                                .join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'drivers' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Drivers & Verification Status ({drivers.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Driver</th>
                      <th className="py-2 pr-4">Verification Status</th>
                      <th className="py-2">Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drivers.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 pr-4 font-medium">
                          {d.user.displayName}
                        </td>
                        <td className="py-2 pr-4 font-mono text-xs">
                          {d.verificationStatus}
                        </td>
                        <td className="py-2 text-xs">
                          {d.isActive ? 'Yes' : 'No'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'fleet' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  Vehicles ({vehicles.length})
                </h2>
                <ul className="divide-y divide-slate-100 text-sm">
                  {vehicles.map((v) => (
                    <li key={v.id} className="flex justify-between py-2">
                      <span className="font-mono font-medium">
                        {v.registrationNumber}
                      </span>
                      <span className="text-xs text-slate-600">
                        Cap {v.capacity} · {v.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  Routes & Stops ({routes.length})
                </h2>
                <ul className="divide-y divide-slate-100 text-sm">
                  {routes.map((r) => (
                    <li key={r.id} className="py-2">
                      <div className="font-medium">
                        <span className="mr-2 font-mono text-xs text-slate-500">
                          {r.code}
                        </span>
                        {r.name}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {r.stops.map((s) => `${s.sequence}. ${s.name}`).join(' → ')}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {activeTab === 'journeys' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Journeys ({journeys.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Route</th>
                      <th className="py-2 pr-4">Driver</th>
                      <th className="py-2 pr-4">Vehicle</th>
                      <th className="py-2 pr-4">Passengers</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {journeys.map((j) => (
                      <tr key={j.id}>
                        <td className="py-2 pr-4 font-medium">{j.route.code}</td>
                        <td className="py-2 pr-4">{j.driver.user.displayName}</td>
                        <td className="py-2 pr-4 font-mono text-xs">
                          {j.vehicle.registrationNumber}
                        </td>
                        <td className="py-2 pr-4 text-xs">{j.passengers.length}</td>
                        <td className="py-2 pr-4 font-mono text-xs">{j.status}</td>
                        <td className="py-2">
                          {j.status === 'PLANNED' &&
                            hasPermission(principal.role, Permission.JOURNEY_MANAGE) && (
                              <button
                                type="button"
                                onClick={() => handlePublishJourney(j.id)}
                                className="rounded bg-brand-green px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-dark"
                              >
                                Publish
                              </button>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'incidents' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Exceptions & Incident Review ({incidents.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Category</th>
                      <th className="py-2 pr-4">Summary</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {incidents.map((inc) => (
                      <tr key={inc.id}>
                        <td className="py-2 pr-4 font-mono text-xs">{inc.category}</td>
                        <td className="py-2 pr-4">{inc.summary}</td>
                        <td className="py-2 pr-4 font-mono text-xs">{inc.status}</td>
                        <td className="py-2 space-x-2">
                          {inc.status === 'OPEN' &&
                            hasPermission(principal.role, Permission.JOURNEY_MANAGE) && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateIncident(inc.id, 'ACKNOWLEDGED')
                                }
                                className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50"
                              >
                                Acknowledge
                              </button>
                            )}
                          {inc.status !== 'RESOLVED' &&
                            hasPermission(principal.role, Permission.JOURNEY_MANAGE) && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateIncident(inc.id, 'RESOLVED')
                                }
                                className="rounded bg-brand-green px-2 py-1 text-xs text-white hover:bg-brand-dark"
                              >
                                Resolve
                              </button>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'audit' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Recent Audit Events ({auditEvents.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Action</th>
                      <th className="py-2 pr-4">Resource</th>
                      <th className="py-2 pr-4">Outcome</th>
                      <th className="py-2">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditEvents.map((evt) => (
                      <tr key={evt.id}>
                        <td className="py-2 pr-4 font-mono text-xs">{evt.action}</td>
                        <td className="py-2 pr-4 text-xs">{evt.resourceType}</td>
                        <td className="py-2 pr-4 text-xs">{evt.outcome}</td>
                        <td className="py-2 text-xs text-slate-500">
                          {new Date(evt.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
