import express from 'express'
import {api} from './server/api.js'
export default {build:{assetsInlineLimit:0,rollupOptions:{output:{manualChunks:{three:["three"]}}}},plugins:[{name:'waiter',configureServer(server){server.middlewares.use(express().use('/api',api))}}]}

