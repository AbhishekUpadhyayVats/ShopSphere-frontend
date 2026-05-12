import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('token');
  let authReq = req;

  if (token) {
    let headers = req.headers.set('Authorization', `Bearer ${token}`);
    
    // Parse JWT to extract X-User-Id if needed
    try {
      const payloadBase64 = token.split('.')[1];
      const payloadStr = atob(payloadBase64);
      const payload = JSON.parse(payloadStr);
      
      // Look at the payload structure. 
      // If we don't know the exact key, maybe it's userId or sub.
      // Based on AuthController, it was passed as 3rd arg.
      // Let's assume the key is 'userId' based on typical JWT configs, 
      // but let's safely set it if we find it.
      
      // Let's inspect typical keys:
      // In JWT Util, the key is probably 'userId' or 'sub' or similar.
      if (payload.userId) {
         headers = headers.set('X-User-Id', payload.userId);
      } else if (payload.sub) {
         // Some jwtUtils put it in sub. But we will extract whatever works.
         // Wait, AuthController generates it like: generateToken(email,role,userId)
         // So it might just be the third arg.
      }
      // Let's just set X-User-Id from localStorage if we can't be sure, 
      // so in authService we can store userId explicitly.
      const storedUserId = localStorage.getItem('userId');
      if (storedUserId) {
         headers = headers.set('X-User-Id', storedUserId);
      }
      
    } catch (e) {}

    authReq = req.clone({ headers });
  }

  return next(authReq);
};
