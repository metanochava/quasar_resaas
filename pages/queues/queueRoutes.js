import { tdc } from '../../services/translation.js'
import './queueDialogs'

const page = (name, title, icon, requiredRole, component, props) => ({
  path: `/${name}`, name, component, props,
  meta: { title: tdc(title), requiresAuth: true, icon, requiredRole },
})
const crud = (name, title, icon, model) =>
  page(name, title, icon, name, () => import('./QueueCrudPage.vue'), { model })

export const queueRoutes = [
  page('queue_attendance', 'Queue attendance', 'support_agent', 'call_queueticket', () => import('./QueueAttendancePage.vue')),
  page('queue_issue', 'Issue ticket', 'confirmation_number', 'add_queueticket', () => import('./QueueIssuePage.vue')),
  page('queue_statistics', 'Queue statistics', 'query_stats', 'statistics_queueticket', () => import('./QueueStatisticsPage.vue')),
  page('list_queuedisplay', 'Queue displays', 'tv', 'list_queuedisplay', () => import('./QueueDisplaysPage.vue')),
  crud('list_queue', 'Queues', 'format_list_numbered', 'Queue'),
  crud('list_queueservice', 'Queue services', 'category', 'QueueService'),
  crud('list_queuecounter', 'Queue counters', 'desk', 'QueueCounter'),
]
