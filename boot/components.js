import { boot } from 'quasar/wrappers'
import { defineAsyncComponent } from 'vue'


// =========================================================
// ENGINE COMPONENTS
// =========================================================

import BtnComponent from './../components/engine/BtnComponent.vue'
import CardComponent from './../components/engine/CardComponent.vue'
import ModalCard from './../components/engine/ModalCard.vue'
import PrintButton from './../components/print/PrintButton.vue'
import PrintDialog from './../components/print/PrintDialog.vue'
import ChartComponent from './../components/engine/ChartComponent.vue'
import TooltipComponent from './../components/engine/TooltipComponent.vue'
import HighlightText from './../components/engine/HighlightText.vue'
import RouteScroll from './../components/layout/RouteScroll.vue'
import DynamicForm from './../components/forms/DynamicForm.vue'
import InputComponent from './../components/engine/InputComponent.vue'
import PhoneComponent from './../components/engine/PhoneComponent.vue'
import JsonComponent from './../components/engine/JsonComponent.vue'
import ArrayComponent from './../components/engine/ArrayComponent.vue'
import RangeComponent from './../components/engine/RangeComponent.vue'
import PercentageComponent from './../components/engine/PercentageComponent.vue'
import MoneyComponent from './../components/engine/MoneyComponent.vue'
import DurationComponent from './../components/engine/DurationComponent.vue'
import DateComponent from './../components/engine/DateComponent.vue'
import TimeComponent from './../components/engine/TimeComponent.vue'
import DateTimeComponent from './../components/engine/DateTimeComponent.vue'
import EditorComponent from './../components/engine/EditorComponent.vue'
import SelectComponent from './../components/engine/SelectComponent.vue'
import MultiSelectComponent from './../components/engine/MultiSelectComponent.vue'
import RelationPickerComponent from './../components/engine/RelationPickerComponent.vue'
import UserGroupsPanel from './../components/user/UserGroupsPanel.vue'
import UserSecurityPanel from './../components/user/UserSecurityPanel.vue'
import DrawerComponent from './../components/engine/DrawerComponent.vue'
import FieldComponent from './../components/engine/FieldComponent.vue'
import FileComponent from './../components/engine/FileComponent.vue'
import FilePreviewCard from './../components/engine/FilePreviewCard.vue'
import PageTitleComponent from './../components/engine/PageTitleComponent.vue'
import CheckBoxComponent from './../components/engine/CheckBoxComponent.vue'
import SwitchComponent from './../components/engine/SwitchComponent.vue'
import Form from './../components/engine/FormComponent.vue'



// =========================================================
// AUTO COMPONENTS
// =========================================================

import AutoForm from './../components/auto/AutoForm.vue'
import FormTwo from './../components/auto/FormTwo.vue'
import FormModal from './../components/auto/FormModal.vue'
import AutoFilter from './../components/auto/AutoFilter.vue'
import ActionForm from './../components/auto/ActionForm.vue'
import AutoTable from './../components/auto/AutoTable.vue'
import AutoCrud from './../components/auto/AutoCrud.vue'
import FormSection from './../components/auto/FormSection.vue'
import ManagementPanel from './../components/auto/ManagementPanel.vue'
import ManagementItem from './../components/auto/ManagementItem.vue'

import ConfirmDeleteDialog from './../components/auto/ConfirmDeleteDialog.vue'


// =========================================================
// GENERAL COMPONENTS
// =========================================================

import AllLogo from './../components/AllLogo.vue'
import TopMenu from './../components/TopMenu.vue'

import PdfRender from './../components/PdfRender.vue'
// pdfjs-dist is heavy and only this viewer needs it: load it on first use
const PdfRenderPro = defineAsyncComponent(() => import('./../components/PdfRenderPro.vue'))

import HeaderBrand from './../components/header/HeaderBrand.vue'


// =========================================================
// HEADER COMPONENTS
// =========================================================

import HeaderSite from './../components/header/HeaderSite.vue'
import HeaderDarkMode from './../components/header/HeaderDarkMode.vue'
import HeaderFullScreen from './../components/header/HeaderFullScreen.vue'
import HeaderLanguage from './../components/header/HeaderLanguage.vue'


// =========================================================
// PERSON COMPONENTS
// =========================================================

import PersonCard from './../components/person/PersonCard.vue'
import PersonCreateDialog from './../components/person/PersonCreateDialog.vue'
import PersonSearch from './../components/person/PersonSearch.vue'
import PersonIntakeSections from './../components/person/PersonIntakeSections.vue'
import PersonProfilePanel from './../components/person/PersonProfilePanel.vue'
import AddressMiniMap from './../components/address/AddressMiniMap.vue'

import  SDashboard from "./../components/DashboardComponent.vue"
import DashboardRenderer from "./../components/dashboard/DashboardRenderer.vue"
import HomeDashboards from "./../components/dashboard/HomeDashboards.vue"


// =========================================================
// THEME COMPONENTS
// =========================================================

import ThemeStudioEngine from './../components/theme/ThemeStudioEngine.vue'
import VisualAreaEditor from './../components/theme/VisualAreaEditor.vue'
import ColorField from './../components/theme/ColorField.vue'
import GradientBuilder from './../components/theme/GradientBuilder.vue'


// =========================================================
// BOOT
// =========================================================

export default boot(({ app }) => {


  // =======================================================
  // ENGINE
  // =======================================================


  app.component('s-dashboard',SDashboard)

  app.component('s-dashboard-renderer', DashboardRenderer)

  app.component('s-dashboard-home', HomeDashboards)

  app.component('s-btn', BtnComponent)

  app.component('s-card', CardComponent)

  app.component('s-tooltip', TooltipComponent)
  // text with the part matching `search` highlighted (case- and accent-insensitive),
  // the same as the left menu's search
  // the area where a layout renders its routes (scrolls inside, not the page)
  app.component('s-route-scroll', RouteScroll)
  // a form from a definition (Form Engine: schema / declarative / hybrid / workflow)
  app.component('s-dynamic-form', DynamicForm)
  app.component('s-highlight', HighlightText)

  app.component('s-input', InputComponent)

  app.component('s-phone', PhoneComponent)
  app.component('s-json', JsonComponent)
  app.component('s-array', ArrayComponent)
  app.component('s-range', RangeComponent)
  app.component('s-percentage', PercentageComponent)
  app.component('s-money', MoneyComponent)
  app.component('s-duration', DurationComponent)

  app.component('s-date', DateComponent)

  app.component('s-time', TimeComponent)

  app.component('s-date-time', DateTimeComponent)

  app.component('s-editor', EditorComponent)

  app.component('s-select', SelectComponent)

  app.component('s-multiselect', MultiSelectComponent)

  // relation_config.variant "card": search + rich preview + create/view/edit
  app.component('s-relation-picker', RelationPickerComponent)

  // profiles (Groups) of one user in the current Entity: list/assign/remove
  app.component('s-user-groups-panel', UserGroupsPanel)

  // password state + audited view of a TEMPORARY password (User details)
  app.component('s-user-security-panel', UserSecurityPanel)

  app.component('s-drawer', DrawerComponent)

  app.component('s-field', FieldComponent)

  app.component('s-file', FileComponent)
  // a stored file: preview card + full-screen viewer (utils/fileKind.js)
  app.component('s-file-preview', FilePreviewCard)

  app.component('s-checkbox', CheckBoxComponent)

  app.component('s-switch', SwitchComponent)
  // Schema 1.0 emits component "s-toggle" for a BooleanField (app_schema.py's
  // _resolve_ui()); this frontend's toggle is s-switch. Without the alias a
  // schema-driven boolean (s-field / FormComponent use f.component as-is)
  // resolved to nothing and rendered no input at all.
  app.component('s-toggle', SwitchComponent)
  app.component('s-page-title', PageTitleComponent)

  app.component('s-form', Form)


  // =======================================================
  // AUTO
  // =======================================================

  app.component('s-auto-form', AutoForm)

  app.component('s-form-two', FormTwo)
  app.component('s-form-modal', FormModal)

  app.component('s-auto-filter', AutoFilter)
  app.component('s-action-form', ActionForm)

  app.component('s-auto-table', AutoTable)

  app.component('s-auto-crud', AutoCrud)

  app.component('s-form-section', FormSection)
  app.component('s-management-panel', ManagementPanel)
  app.component('s-management-item', ManagementItem)



  app.component('s-confirm-delete',  ConfirmDeleteDialog  )
  app.component('s-modal-card', ModalCard)
  // a printable document (core/printing): opens the print dialog
  app.component('s-print-btn', PrintButton)
  // the print dialog itself (preview, printer, paper): <s-print-dialog v-model document object-id>
  app.component('s-print-dialog', PrintDialog)
  app.component('s-chart', ChartComponent)


  // =======================================================
  // GENERAL
  // =======================================================

  app.component('s-all-logo', AllLogo)

  app.component('s-top-menu', TopMenu)

  app.component('s-pdf-render', PdfRender)

  app.component('s-pdf-render-pro', PdfRenderPro)

  app.component('s-header-brand', HeaderBrand)


  // =======================================================
  // HEADER
  // =======================================================

  app.component( 's-header-site', HeaderSite )
  app.component( 's-header-dark-mode', HeaderDarkMode  )

  app.component( 's-header-full-screen', HeaderFullScreen )

  app.component( 's-header-language',  HeaderLanguage )


  // =======================================================
  // PERSON
  // =======================================================

  app.component( 's-person-card', PersonCard )

  app.component( 's-person-create-dialog', PersonCreateDialog )

  app.component( 's-person-search', PersonSearch )
  app.component( 's-person-intake', PersonIntakeSections )
  app.component( 's-person-profile', PersonProfilePanel )
  app.component( 's-address-map', AddressMiniMap )


  // =======================================================
  // THEME
  // =======================================================

  app.component( 's-theme-studio', ThemeStudioEngine )

  app.component( 's-visual-area-editor', VisualAreaEditor )

  app.component( 's-color-field', ColorField )

  app.component( 's-gradient-builder', GradientBuilder )

})