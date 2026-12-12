<template>
  <div class="header-user">
    <!-- REGISTAR ENTIDADE -->
    <q-dialog v-model="showRegisterEntity" persistent>
      <RegisterEntity />
    </q-dialog>

    <!-- CONFIRMAÇÃO DE LOGOUT -->
    <q-dialog v-model="pergunta" persistent>
      <s-modal-card
        :title="ssoOn ? tdc('How do you want to sign out?') : tdc('Which one do you want to log out of')"
        icon="logout"
        width="380px"
      >
        <!-- single sign-on: this site only, or every site of this browser
             (last). This site only keeps the Entity as the login hint, as
             "log out of this Entity" does -->
        <div v-if="ssoOn" class="column q-gutter-y-sm">
          <s-btn
            outline
            color="primary"
            icon="web_asset_off"
            class="full-width"
            :label="tdc('Sign out of this site only')"
            data-test="logout-only-here"
            @click="logoutSso(true)"
          >
            <s-tooltip>{{ tdc('The other sites stay signed in, and this one no longer signs you in by itself') }}</s-tooltip>
          </s-btn>

          <s-btn
            unelevated
            color="negative"
            icon="logout"
            class="full-width"
            :label="tdc('Sign out of every site')"
            data-test="logout-everywhere"
            @click="logoutSso(false)"
          >
            <s-tooltip>{{ tdc('You will be signed out of every site in this browser') }}</s-tooltip>
          </s-btn>
        </div>

        <div v-else class="column q-gutter-y-sm">
          <s-btn
            v-if="User.Entity"
            flat
            color="primary"
            class="full-width"
            @click="logoutEntity"
          >
            <span class="ellipsis">
              {{ tdc(User.Entity?.name) }}
            </span>
          </s-btn>

          <s-btn
            v-if="User.EntityType"
            flat
            color="primary"
            class="full-width"
            @click="logoutEntityType"
          >
            <span class="ellipsis">
              {{ tdc(User.EntityType?.name) }}
            </span>
          </s-btn>
        </div>

        <template #footer>
          <s-btn
            flat
            color="grey"
            :label="tdc('Cancel')"
            v-close-popup
          />
        </template>
      </s-modal-card>
    </q-dialog>

    <!-- BOTÃO DO UTILIZADOR -->
    <s-btn
      
      flat
      class="user-button"
      aria-label="Menu do utilizador"
    >
      <q-avatar size="45px" class="bg-white">
        <img
          :src="User?.profile"
          alt="Perfil"
          class="profile-image"
        />
      </q-avatar>

      <s-tooltip>
        {{ User?.username || tdc('Guest') }}
      </s-tooltip>

      <!-- MENU -->
      <q-menu
        anchor="bottom right"
        self="top right"
        :offset="[0, 5]"
        class="header-user-menu"
      >
        <s-card
          flat
          bordered
          square
          class="user-menu-card"
        >
          <!-- PERFIL -->
          <q-card-section
            v-if="User"
            class="text-center q-pa-md"
          >
            <q-avatar size="100px">
              <img
                :src="User?.profile"
                alt="Perfil"
                class="profile-image"
              />
            </q-avatar>

            <div class="username text-grey-9 text-h6 q-mt-sm">
              {{ User?.username }}
            </div>
          </q-card-section>

          <q-separator v-if="User" />

          <!-- ENTIDADES -->
          <!-- only when there is something to choose: a user with no Entity
               (or no Branch) sees no empty Entity / Branch entry -->
          <q-expansion-item
            v-if="User.data && User.Entitys?.length"
            v-model="entityClosed"
            data-test="header-entities"
            dense
            group="header-user-group"
            :label="User?.Entity?.name || tdc('Entity')"
            header-class="text-grey-9"
            class="menu-expansion"
          >
            <q-separator />

            <q-item
              v-if="User.EntityType?.crair_entity"
              dense
              clickable
              :to="{ name: 'add_entity_self' }"
            >
              <q-item-section class="item-content">
                <q-item-label
                  overline
                  class="text-primary ellipsis text-center"
                  data-test="register-entity"
                >
                  {{ tdc('Register Entity') }}
                </q-item-label>
              </q-item-section>
            </q-item>

            <q-item
              v-for="entity in User?.Entitys || []"
              :key="entity?.id"
              dense
              clickable
              @click="selectEntity(entity)"
            >
              <q-item-section class="item-content">
                <q-item-label overline class="ellipsis">
                  {{ tdc(entity?.name) }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-expansion-item>

          <!-- SUCURSAIS -->
          <q-expansion-item
            v-if="User.data && User.Branchs?.length"
            v-model="branchClosed"
            data-test="header-branches"
            dense
            group="header-user-group"
            :label="User?.Branch?.name || tdc('Branch')"
            header-class="text-grey-9"
            class="menu-expansion"
          >
            <q-separator />

            <q-item
              v-for="branch in User?.Branchs || []"
              :key="branch?.id"
              dense
              clickable
              @click="selectBranch(branch)"
            >
              <q-item-section class="item-content">
                <q-item-label overline class="ellipsis">
                  {{ tdc(branch?.name) }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-expansion-item>

          <!-- ======================================================== -->
          <!-- GRUPOS -->
          <!-- ======================================================== -->


          <GroupSelector  v-if="User.data" />

          <!-- very small screens: dark mode, full screen and language live
               here (the header hides its own buttons for them) -->
          <template v-if="$q.screen.xs">
            <q-separator />
            <HeaderPreferences />
          </template>

          <q-separator />
          <!-- UTILIZADOR AUTENTICADO -->
          <q-card-actions
            v-if="User.data"
            align="around"
            class="menu-actions"
          >
            <!-- the public site of the EntityType ('/', route 'site') -->
            <s-btn
              icon="public"
              dense
              flat
              color="primary"
              v-close-popup
              data-test="header-site"
              :to="{ name: 'site' }"
            >
              <s-tooltip>
                {{ tdc('Go to site') }}
              </s-tooltip>
            </s-btn>

            <!-- each action its own colour, all from the Theme (database):
                 site primary, settings secondary, appearance accent,
                 sign out negative -->
            <s-btn
              icon="settings"
              dense
              flat
              color="secondary"
              v-close-popup
              data-test="header-settings"
              @click="$router.push({ name: 'account' })"
            >
              <s-tooltip>
                {{ tdc('Settings') }}
              </s-tooltip>

            </s-btn>

            <s-btn
              icon="palette"
              dense
              flat
              color="accent"
              data-test="header-appearance"
              v-close-popup
              @click="User.toggleThemeStudio()"
            >
              <s-tooltip>
                {{ tdc('Appearance') }}
              </s-tooltip>
            </s-btn>

            <s-btn

              icon="logout"
              dense
              flat
              color="negative"
              @click="pergunta = true"
            >
              <s-tooltip>
                {{ tdc('Logout') }}
              </s-tooltip>
            </s-btn>
          </q-card-actions>

          <!-- VISITANTE: only without a session. With a live session whose data
               is still loading (e.g. right after a reload on /account) the
               sign-in and register buttons must not appear -->
          <q-card-actions
            v-else-if="!User.hasSession()"
            align="around"
            class="menu-actions"
          >
            <s-btn
              
              icon="person_add"
              dense
              flat
              color="primary"
              :to="{ name: 'registarUser' }"
            >
              <s-tooltip>
                {{ tdc('Register') }}
              </s-tooltip>
            </s-btn>

            <s-btn
              
              icon="login"
              dense
              flat
              color="secondary"
              :to="{ name: 'login' }"
            >
              <s-tooltip>
                {{ tdc('Login') }}
              </s-tooltip>
            </s-btn>
          </q-card-actions>
        </s-card>
      </q-menu>
    </s-btn>
  </div>
</template>

<script>
import { defineComponent } from 'vue'

import { useUserStore } from '../../stores/UserStore'
import { useGroupStore } from '../../stores/GroupStore'
import { useEntityStore } from '../../stores/EntityStore'
import { useBranchStore } from '../../stores/BranchStore'

import RegisterEntity from './RegisterEntity.vue'

import { tdc } from '../../services/translation'
import { ssoEnabled } from '../../services/sso'
import { sharesCentralSession } from '../../services/sessionSite'
import { profileSplint } from '../../utils/profile.js'
import GroupSelector from './../GroupSelector.vue'
import HeaderPreferences from './HeaderPreferences.vue'

export default defineComponent({
  name: 'HeaderUser',

  components: {
    RegisterEntity,
    GroupSelector,
    HeaderPreferences
  },

  setup () {
    const User = useUserStore()
    const Entity = useEntityStore()
    const Group = useGroupStore()
    const Branch = useBranchStore()

    return {
      User,
      Entity,
      Group,
      Branch,
      tdc,
      profileSplint,
      // "this site only" exists only where the site has its own session: on
      // the sites that share the API cookie signing out is for all of them
      ssoOn: ssoEnabled() && !sharesCentralSession(),
      
    }
  },

  data () {
    return {
      branchClosed: false,
      entityClosed: false,
      pergunta: false,
      showRegisterEntity: false,
      sessionInterval: null
    }
  },

  watch: {
    // a NEW profile (another id) opens the dashboard; the same profile read
    // again from storage (UserStore.loadFromStorage, e.g. when AuthLayout
    // mounts on '/') is no change and must not move the user
    'User.Group' (val, old) {
      if (!val || val.id === old?.id) return

      const allowedRoutes = [
        'welcome',
        'site'
      ]

      if (!allowedRoutes.includes(this.$route.name)) {
        this.$router.push({
          name: 'dashboard'
        })
      }

      this.User.getMenus()
    },

    'User.Entity' (val, old) {
      if (!val || val.id === old?.id) return

      this.User.getMenus()
      this.Entity.setEntityModelos(val.id)
    },

    'User.isLogout' (val) {
      if (!val) return

      if (this.User.Entity) {
        this.$router.push({
          name: 'login',
          query: {
            entity: this.User.Entity.id
          }
        })

        return
      }

      this.$router.push({
        name: 'login'
      })
    }
  },

  mounted () {
    this.startSessionWatcher()
  },

  beforeUnmount () {
    this.stopSessionWatcher()
  },

  methods: {
    selectEntity (entity) {
      this.entityClosed = false
      this.branchClosed = true
      this.Entity.select(entity)
    },

    selectBranch (branch) {
      this.branchClosed = false
      this.Branch.select(branch)
    },

    logoutEntity () {
      this.pergunta = false
      this.User.logout(this.User.Entity?.id)
    },

    logoutEntityType () {
      this.pergunta = false
      this.User.logout('x')
    },

    // single sign-on: every site of this browser, or this one only
    logoutSso (onlyHere) {
      this.pergunta = false
      this.User.logout(this.User.Entity?.id || 'x', { onlyHere })
    },
 

    startSessionWatcher () {
      this.stopSessionWatcher()

      this.sessionInterval = setInterval(() => {
        this.User.checkSession()
      }, 30000)
    },

    stopSessionWatcher () {
      if (!this.sessionInterval) return

      clearInterval(this.sessionInterval)
      this.sessionInterval = null
    }
  }
})
</script>

<style scoped>
.header-user {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  min-width: 0;
  overflow: visible;
}

.user-button {
  flex: 0 0 auto;
  max-width: 100%;
  /* the avatar is the button: no extra side padding, so it sits at the
     header's own padding from the right edge, like the brand on the left */
  padding: 0;
  min-height: 0;
  border-radius: 50%;
}

.profile-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-menu-card {
  width: min(270px, calc(100vw - 16px));
  max-width: calc(100vw - 16px);
  overflow-x: hidden;
}

.username {
  width: 100%;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.menu-expansion {
  width: 100%;
  max-width: 100%;
  overflow: hidden;
}

.item-content {
  min-width: 0;
  max-width: 100%;
}

.group-button {
  min-width: 0;
  max-width: 100%;
  border-color: transparent;
}

.group-button :deep(.q-btn__content) {
  width: 100%;
  min-width: 0;
  overflow: hidden;
}

.group-list {
  width: min(270px, calc(100vw - 16px));
  max-width: calc(100vw - 16px);
  overflow-x: hidden;
}

.menu-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  max-width: 100%;
}

.menu-actions :deep(.q-btn) {
  flex: 1 1 auto;
  min-width: 0;
}

.ellipsis {
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
