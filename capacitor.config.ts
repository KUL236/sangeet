import type {CapacitorConfig} from '@capacitor/cli'
const config:CapacitorConfig={appId:'com.meesho.musicplayer',appName:'Spotify From Meesho',webDir:'dist',
 // Set your deployed Netlify URL so the app can reach /.netlify/functions/youtube-search
 server:{androidScheme:'https'}}
export default config
