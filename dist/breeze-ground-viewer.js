(() => {
  const canvas = document.getElementById('ground-viewer');
  const loading = document.getElementById('ground-loading');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  let active = false, ready = false, dragging = false, frame = 0, lastX = 0, lastY = 0;
  let yaw = 0, pitch = 0, zoom = 1.55, lastInteraction = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let program, texture, position, uniforms, loadedSource = '', loadToken = 0;

  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }
  function init() {
    if (!gl) throw new Error('WebGL is unavailable');
    const vertex = shader(gl.VERTEX_SHADER, `attribute vec2 a_position;
      varying vec2 v_uv;
      void main(){v_uv=(a_position+1.0)*0.5;gl_Position=vec4(a_position,0.0,1.0);}`);
    const fragment = shader(gl.FRAGMENT_SHADER, `precision highp float;
      varying vec2 v_uv;
      uniform sampler2D u_image;
      uniform vec2 u_resolution;
      uniform float u_yaw,u_pitch,u_tan;
      void main(){
        vec2 point=(v_uv*2.0-1.0);
        float halfHeight=0.5/u_tan;
        float halfWidth=min(0.49,halfHeight*(u_resolution.x/u_resolution.y)/(2752.0/1536.0));
        vec2 halfFrame=vec2(halfWidth,halfHeight);
        vec2 center=clamp(vec2(0.5+u_yaw*0.18,0.5+u_pitch*0.15),halfFrame,vec2(1.0)-halfFrame);
        vec2 uv=center+point*halfFrame;
        gl_FragColor=texture2D(u_image,uv);
      }`);
    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    uniforms = ['u_image','u_resolution','u_yaw','u_pitch','u_tan'].map(name => gl.getUniformLocation(program, name));
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
    }
    gl?.viewport(0, 0, canvas.width, canvas.height);
  }
  function render() {
    frame = 0;
    if (!active || !ready) return;
    resize();
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uniforms[0], 0);
    gl.uniform2f(uniforms[1], canvas.width, canvas.height);
    gl.uniform1f(uniforms[2], yaw);
    gl.uniform1f(uniforms[3], pitch);
    gl.uniform1f(uniforms[4], zoom);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    frame = requestAnimationFrame(render);
  }
  function start() {
    const src = './assets/breeze/amenities/breeze-lobby.webp';
    active = true;
    yaw = 0;
    pitch = 0;
    zoom = 1.55;
    lastInteraction = performance.now();
    if (ready && loadedSource === src) { if (!frame) frame = requestAnimationFrame(render);  return; }
    ready = false;
    loadedSource = src;
    const token = ++loadToken;
    loading.hidden = false;
    try { if (!program) init(); }
    catch (error) { loading.textContent = 'The interactive view is unavailable on this device.'; return; }
    const image = new Image();
    image.onload = () => {
      if (token !== loadToken) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      ready = true;
      loading.hidden = true;
      if (active && !frame) frame = requestAnimationFrame(render);
      
    };
    image.onerror = () => { if (token === loadToken) loading.textContent = 'The look-around view could not load.'; };
    image.src = src;
  }
  function stop() { active = false; dragging = false; loadToken++; cancelAnimationFrame(frame); frame = 0; }
  canvas.addEventListener('pointerdown', event => {
    if (!active) return;
    dragging = true; lastX = event.clientX; lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    lastInteraction = performance.now();
  });
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return;
    yaw -= (event.clientX - lastX) * 0.004;
    pitch = Math.max(-1.35, Math.min(1.35, pitch + (event.clientY - lastY) * 0.0035));
    lastX = event.clientX; lastY = event.clientY;
    lastInteraction = performance.now();
  });
  const release = () => { dragging = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('wheel', event => {
    if (!active) return;
    event.preventDefault();
    zoom = Math.max(1, Math.min(2.2, zoom - Math.sign(event.deltaY) * 0.08));
    lastInteraction = performance.now();
  }, { passive: false });
  window.addEventListener('keydown', event => {
    if (!active || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') yaw += 0.11;
    if (event.key === 'ArrowRight') yaw -= 0.11;
    if (event.key === 'ArrowUp') pitch = Math.min(1.5, pitch + 0.08);
    if (event.key === 'ArrowDown') pitch = Math.max(-1.5, pitch - 0.08);
    lastInteraction = performance.now();
  });
  window.OzoneGroundViewer = { start, stop };
})();

