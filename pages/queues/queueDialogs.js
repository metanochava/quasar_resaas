// Dialogs any module's dashboard may open on a row that has a ticket:
// row `ticket_id` + `ticket` (its number); see django_resaas docs features/queues.md
import { defineAsyncComponent } from 'vue'

import { registerDashboardDialog } from '../../services/dashboardDialogs'

registerDashboardDialog('queues.ticket', defineAsyncComponent(() => import('./QueueTicketDialog.vue')))
registerDashboardDialog('queues.call', defineAsyncComponent(() => import('./QueueCallDialog.vue')))
