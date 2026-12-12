var T=globalThis,k=T.ShadowRoot&&(T.ShadyCSS===void 0||T.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,j=Symbol(),rt=new WeakMap,E=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==j)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(k&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=rt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&rt.set(e,t))}return t}toString(){return this.cssText}},ot=n=>new E(typeof n=="string"?n:n+"",void 0,j),B=(n,...t)=>{let e=n.length===1?n[0]:t.reduce((s,i,r)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+n[r+1],n[0]);return new E(e,n,j)},at=(n,t)=>{if(k)n.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=T.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,n.appendChild(s)}},q=k?n=>n:n=>n instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return ot(e)})(n):n;var{is:St,defineProperty:Et,getOwnPropertyDescriptor:xt,getOwnPropertyNames:Ct,getOwnPropertySymbols:Rt,getPrototypeOf:Pt}=Object,M=globalThis,lt=M.trustedTypes,Nt=lt?lt.emptyScript:"",Ot=M.reactiveElementPolyfillSupport,x=(n,t)=>n,V={toAttribute(n,t){switch(t){case Boolean:n=n?Nt:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,t){let e=n;switch(t){case Boolean:e=n!==null;break;case Number:e=n===null?null:Number(n);break;case Object:case Array:try{e=JSON.parse(n)}catch{e=null}}return e}},ct=(n,t)=>!St(n,t),ht={attribute:!0,type:String,converter:V,reflect:!1,useDefault:!1,hasChanged:ct};Symbol.metadata??=Symbol("metadata"),M.litPropertyMetadata??=new WeakMap;var _=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=ht){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&Et(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:r}=xt(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:i,set(o){let l=i?.call(this);r?.call(this,o),this.requestUpdate(t,l,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??ht}static _$Ei(){if(this.hasOwnProperty(x("elementProperties")))return;let t=Pt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(x("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(x("properties"))){let e=this.properties,s=[...Ct(e),...Rt(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(q(i))}else t!==void 0&&e.push(q(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return at(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let r=(s.converter?.toAttribute!==void 0?s.converter:V).toAttribute(e,s.type);this._$Em=t,r==null?this.removeAttribute(i):this.setAttribute(i,r),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let r=s.getPropertyOptions(i),o=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:V;this._$Em=i;let l=o.fromAttribute(e,r.type);this[i]=l??this._$Ej?.get(i)??l,this._$Em=null}}requestUpdate(t,e,s,i=!1,r){if(t!==void 0){let o=this.constructor;if(i===!1&&(r=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??ct)(r,e)||s.useDefault&&s.reflect&&r===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:r},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),r!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,r]of this._$Ep)this[i]=r;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,r]of s){let{wrapped:o}=r,l=this[i];o!==!0||this._$AL.has(i)||l===void 0||this.C(i,void 0,r,l)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};_.elementStyles=[],_.shadowRootOptions={mode:"open"},_[x("elementProperties")]=new Map,_[x("finalized")]=new Map,Ot?.({ReactiveElement:_}),(M.reactiveElementVersions??=[]).push("2.1.2");var Z=globalThis,dt=n=>n,L=Z.trustedTypes,pt=L?L.createPolicy("lit-html",{createHTML:n=>n}):void 0,yt="$lit$",$=`lit$${Math.random().toFixed(9).slice(2)}$`,mt="?"+$,Ut=`<${mt}>`,A=document,R=()=>A.createComment(""),P=n=>n===null||typeof n!="object"&&typeof n!="function",Q=Array.isArray,Ht=n=>Q(n)||typeof n?.[Symbol.iterator]=="function",K=`[ 	
\f\r]`,C=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ut=/-->/g,ft=/>/g,m=RegExp(`>|${K}(?:([^\\s"'>=/]+)(${K}*=${K}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),_t=/'/g,gt=/"/g,vt=/^(?:script|style|textarea|title)$/i,tt=n=>(t,...e)=>({_$litType$:n,strings:t,values:e}),u=tt(1),qt=tt(2),Vt=tt(3),w=Symbol.for("lit-noChange"),c=Symbol.for("lit-nothing"),$t=new WeakMap,v=A.createTreeWalker(A,129);function At(n,t){if(!Q(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return pt!==void 0?pt.createHTML(t):t}var Tt=(n,t)=>{let e=n.length-1,s=[],i,r=t===2?"<svg>":t===3?"<math>":"",o=C;for(let l=0;l<e;l++){let a=n[l],d,p,h=-1,f=0;for(;f<a.length&&(o.lastIndex=f,p=o.exec(a),p!==null);)f=o.lastIndex,o===C?p[1]==="!--"?o=ut:p[1]!==void 0?o=ft:p[2]!==void 0?(vt.test(p[2])&&(i=RegExp("</"+p[2],"g")),o=m):p[3]!==void 0&&(o=m):o===m?p[0]===">"?(o=i??C,h=-1):p[1]===void 0?h=-2:(h=o.lastIndex-p[2].length,d=p[1],o=p[3]===void 0?m:p[3]==='"'?gt:_t):o===gt||o===_t?o=m:o===ut||o===ft?o=C:(o=m,i=void 0);let g=o===m&&n[l+1].startsWith("/>")?" ":"";r+=o===C?a+Ut:h>=0?(s.push(d),a.slice(0,h)+yt+a.slice(h)+$+g):a+$+(h===-2?l:g)}return[At(n,r+(n[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},N=class n{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let r=0,o=0,l=t.length-1,a=this.parts,[d,p]=Tt(t,e);if(this.el=n.createElement(d,s),v.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=v.nextNode())!==null&&a.length<l;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(yt)){let f=p[o++],g=i.getAttribute(h).split($),H=/([.?@])?(.*)/.exec(f);a.push({type:1,index:r,name:H[2],strings:g,ctor:H[1]==="."?G:H[1]==="?"?J:H[1]==="@"?X:S}),i.removeAttribute(h)}else h.startsWith($)&&(a.push({type:6,index:r}),i.removeAttribute(h));if(vt.test(i.tagName)){let h=i.textContent.split($),f=h.length-1;if(f>0){i.textContent=L?L.emptyScript:"";for(let g=0;g<f;g++)i.append(h[g],R()),v.nextNode(),a.push({type:2,index:++r});i.append(h[f],R())}}}else if(i.nodeType===8)if(i.data===mt)a.push({type:2,index:r});else{let h=-1;for(;(h=i.data.indexOf($,h+1))!==-1;)a.push({type:7,index:r}),h+=$.length-1}r++}}static createElement(t,e){let s=A.createElement("template");return s.innerHTML=t,s}};function b(n,t,e=n,s){if(t===w)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,r=P(t)?void 0:t._$litDirective$;return i?.constructor!==r&&(i?._$AO?.(!1),r===void 0?i=void 0:(i=new r(n),i._$AT(n,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=b(n,i._$AS(n,t.values),i,s)),t}var F=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??A).importNode(e,!0);v.currentNode=i;let r=v.nextNode(),o=0,l=0,a=s[0];for(;a!==void 0;){if(o===a.index){let d;a.type===2?d=new O(r,r.nextSibling,this,t):a.type===1?d=new a.ctor(r,a.name,a.strings,this,t):a.type===6&&(d=new Y(r,this,t)),this._$AV.push(d),a=s[++l]}o!==a?.index&&(r=v.nextNode(),o++)}return v.currentNode=A,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},O=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=c,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=b(this,t,e),P(t)?t===c||t==null||t===""?(this._$AH!==c&&this._$AR(),this._$AH=c):t!==this._$AH&&t!==w&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Ht(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==c&&P(this._$AH)?this._$AA.nextSibling.data=t:this.T(A.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=N.createElement(At(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let r=new F(i,this),o=r.u(this.options);r.p(e),this.T(o),this._$AH=r}}_$AC(t){let e=$t.get(t.strings);return e===void 0&&$t.set(t.strings,e=new N(t)),e}k(t){Q(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let r of t)i===e.length?e.push(s=new n(this.O(R()),this.O(R()),this,this.options)):s=e[i],s._$AI(r),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=dt(t).nextSibling;dt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},S=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,r){this.type=1,this._$AH=c,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=r,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=c}_$AI(t,e=this,s,i){let r=this.strings,o=!1;if(r===void 0)t=b(this,t,e,0),o=!P(t)||t!==this._$AH&&t!==w,o&&(this._$AH=t);else{let l=t,a,d;for(t=r[0],a=0;a<r.length-1;a++)d=b(this,l[s+a],e,a),d===w&&(d=this._$AH[a]),o||=!P(d)||d!==this._$AH[a],d===c?t=c:t!==c&&(t+=(d??"")+r[a+1]),this._$AH[a]=d}o&&!i&&this.j(t)}j(t){t===c?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},G=class extends S{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===c?void 0:t}},J=class extends S{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==c)}},X=class extends S{constructor(t,e,s,i,r){super(t,e,s,i,r),this.type=5}_$AI(t,e=this){if((t=b(this,t,e,0)??c)===w)return;let s=this._$AH,i=t===c&&s!==c||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,r=t!==c&&(s===c||i);i&&this.element.removeEventListener(this.name,this,s),r&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Y=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){b(this,t)}};var kt=Z.litHtmlPolyfillSupport;kt?.(N,O),(Z.litHtmlVersions??=[]).push("3.3.3");var wt=(n,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let r=e?.renderBefore??null;s._$litPart$=i=new O(t.insertBefore(R(),r),r,void 0,e??{})}return i._$AI(n),i};var et=globalThis,y=class extends _{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=wt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return w}};y._$litElement$=!0,y.finalized=!0,et.litElementHydrateSupport?.({LitElement:y});var Mt=et.litElementPolyfillSupport;Mt?.({LitElement:y});(et.litElementVersions??=[]).push("4.2.2");var I=["daily","weekly","monthly"],D="github_trending",Lt={daily:`sensor.${D}_daily`,weekly:`sensor.${D}_weekly`,monthly:`sensor.${D}_monthly`};function U(n,t,e){let s={};for(let i of I){let r=e[`${i}_entity`];if(typeof r=="string"&&r){s[i]=r;continue}let o=n?.find(a=>a.pl===D&&a.tk===i&&a.ei);if(o?.ei){s[i]=o.ei;continue}let l=Lt[i];s[i]=t?.[l]?l:null}return s}var Dt={cs:{daily:"V\u010Dera",weekly:"7 dn\xED",monthly:"30 dn\xED"},en:{daily:"Yesterday",weekly:"Last 7 days",monthly:"Last 30 days"}};function bt(n){return n.replace(/\u00a0|\u202f/g," ")}function st(n,t){return bt(new Intl.NumberFormat(t).format(n))}function it(n,t){return n==null?"":"+"+bt(new Intl.NumberFormat(t).format(n))}function nt(n,t){if(n.length<=t)return n;let e=n.slice(0,t),s=e.lastIndexOf(" ");return(s>0?e.slice(0,s):e)+"\u2026"}function W(n,t){return Dt[t]?.[n]??n}var It=120,z=class extends y{static properties={_config:{state:!0},_window:{state:!0},_entities:{state:!0}};_registryRequested=!1;constructor(){super(),this._config={},this._window="daily",this._entities={daily:null,weekly:null,monthly:null}}setConfig(t){this._config=t??{};let e=this._config.default_window;this._window=e&&I.includes(e)?e:"daily",this._entities=U(this._registry,this._hass?.states,this._config)}set hass(t){this._hass=t,this._entities=U(this._registry,t.states,this._config),this._registryRequested||(this._registryRequested=!0,this._loadRegistry()),this.requestUpdate()}getCardSize(){return 6}async _loadRegistry(){let t=this._hass;if(t?.callWS)try{let e=await t.callWS({type:"config/entity_registry/list_for_display"});this._registry=e?.entities??[],this._entities=U(this._registry,this._hass?.states,this._config)}catch{}}_language(){return this._hass?.locale?.language??"en"}_state(){let t=this._entities[this._window];return t?this._hass?.states[t]:void 0}_body(){if(!this._entities[this._window])return u`<p class="hint">
        GitHub Trending integration not found. Install it, then reload the page.
      </p>`;let e=this._state();if(!e||e.state==="unavailable"||e.state==="unknown")return u`<p class="hint">
        No data yet for ${W(this._window,this._language())}.
      </p>`;let s=e.attributes.repos??[];if(!s.length)return u`<p class="hint">No repositories in this window.</p>`;let i=this._language(),r=this._config.count??10,o=e.attributes.stale===!0;return u`${o?u`<p class="stale">
          The last update failed, showing the previous data.
        </p>`:c}<ol>
      ${s.slice(0,r).map(l=>{let a=String(l.repo??""),d=Number(l.stars??0),p=it(l.today===null||l.today===void 0?null:Number(l.today),i),h=l.desc?nt(String(l.desc),It):"";return u`<li>
          <a href="https://github.com/${a}" target="_blank" rel="noreferrer"
            >${a}</a
          >
          <span class="stars">★ ${st(d,i)}</span>
          ${p?u`<span class="delta">${p}</span>`:c}
          ${l.lang?u`<span class="lang">${l.lang}</span>`:c}
          ${h?u`<div class="desc">${h}</div>`:c}
        </li>`})}
    </ol>`}render(){let t=this._language();return u`
      <ha-card .header=${this._config.title??"GitHub Trending"}>
        <div class="content">
          <div class="windows" role="tablist">
            ${I.map(e=>u`<button
                role="tab"
                aria-selected=${e===this._window}
                class=${e===this._window?"active":""}
                @click=${()=>{this._window=e}}
              >
                ${W(e,t)}
              </button>`)}
          </div>
          ${this._body()}
          <div class="footer">
            <a href="https://github.com/trending" target="_blank" rel="noreferrer"
              >github.com/trending</a
            >
          </div>
        </div>
      </ha-card>
    `}static styles=B`
    .content {
      padding: 0 16px 12px;
    }
    .windows {
      display: flex;
      gap: 4px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }
    .windows button {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: transparent;
      border-radius: 16px;
      padding: 4px 12px;
      cursor: pointer;
      color: var(--primary-text-color);
      font-size: 0.85rem;
    }
    .windows button.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    ol {
      margin: 0;
      padding-left: 20px;
    }
    li {
      margin-bottom: 6px;
      line-height: 1.35;
    }
    a {
      color: var(--primary-color);
      text-decoration: none;
      font-weight: 500;
    }
    .stars {
      margin-left: 6px;
      white-space: nowrap;
    }
    .delta {
      margin-left: 6px;
      color: var(--success-color, #2e7d32);
      white-space: nowrap;
    }
    .lang {
      margin-left: 6px;
      color: var(--secondary-text-color);
      font-size: 0.85rem;
    }
    .desc {
      color: var(--secondary-text-color);
      font-size: 0.85rem;
    }
    .stale {
      color: var(--warning-color, #ff9800);
      font-size: 0.8rem;
      margin: 0 0 6px;
    }
    .hint {
      color: var(--secondary-text-color);
      margin: 8px 0;
    }
    .footer {
      margin-top: 8px;
      font-size: 0.75rem;
    }
    .footer a {
      color: var(--secondary-text-color);
    }
  `};customElements.define("github-trending-card",z);export{z as GitHubTrendingCard,nt as clip,it as formatDelta,st as formatStars,U as resolveEntities,W as windowLabel};
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
