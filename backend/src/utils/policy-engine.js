/**
 * Motor ABAC — productos (TechStore).
 * Roles: Administrador | Admin | Gerente | Empleado | Auditor
 */

const {
  isAdmin,
  isGerente,
  isEmpleado,
  isAuditor
} = require("./roles");

function boolPremium(v) {
  return Number(v) === 1 || v === true;
}

function tiendaNumerica(val) {

  const n =
    Number(val);

  return Number.isFinite(n)

    ? n

    : NaN;

}

exports.evaluateProductPolicy = ({
  rol,
  userTiendaId,
  operation,
  product,
  body
}) => {

  const tid = tiendaNumerica(userTiendaId);

  const sinTiendaGerenteEmp =
    (
      isGerente(rol) ||
      isEmpleado(rol)
    )

    && Number.isNaN(tid);


  if (sinTiendaGerenteEmp) {
    return {
      allowed: false,
      message:
        "Tu usuario no tiene tienda asignada. Solicita alta al administrador."
    };
  }

  if (operation === "SELECT") {

    if (

      isAdmin(rol) ||

      isAuditor(rol)

    ) {

      return { allowed: true, filter: null };

    }



    if (isGerente(rol) || isEmpleado(rol)) {
      return {
        allowed: true,
        filter: { tienda_id: tid }
      };
    }



    return { allowed: false, message: "Rol sin permiso de consulta" };
  }



  if (operation === "INSERT") {
    if (isAuditor(rol)) {
      return {

        allowed: false,

        message: "El auditor no puede crear productos"

      };

    }

    if (isAdmin(rol)) {
      return { allowed: true };
    }



    const bodyTienda = tiendaNumerica(body.tienda_id);


    if (isGerente(rol)) {
      if (bodyTienda !== tid) {

        return {

          allowed: false,

          message: "Solo puede crear productos en su tienda"

        };

      }



      return { allowed: true };
    }



    if (isEmpleado(rol)) {
      if (bodyTienda !== tid) {



        return {

          allowed: false,

          message: "Solo puede crear productos en su tienda"

        };

      }

      if (boolPremium(body.es_premium)) {
        return {
          allowed: false,
          message: "Los empleados no pueden crear productos premium"
        };
      }
      return { allowed: true };
    }
    return { allowed: false, message: "Sin permiso" };
  }



  if (operation === "UPDATE") {

    if (isAuditor(rol)) {



      return {
        allowed: false,
        message: "El auditor no puede modificar productos"
      };
    }



    if (!product) {
      return { allowed: false, message: "Producto no encontrado" };
    }


    if (isAdmin(rol)) {
      return { allowed: true, fields: "all" };
    }


    if (isGerente(rol)) {
      const pTid =

        tiendaNumerica(product.tienda_id);


      if (pTid !== tid) {
        return {
          allowed: false,
          message: "No puede modificar productos de otra tienda"
        };
      }
      if (

        body.categoria !== undefined &&

        String(body.categoria) !== String(product.categoria)
      ) {
        return {
          allowed: false,
          message: "El gerente no puede modificar la categoría"
        };
      }
      return { allowed: true, fields: "gerente" };

    }



    if (isEmpleado(rol)) {
      if (tiendaNumerica(product.tienda_id) !== tid) {
        return {
          allowed: false,
          message: "No pertenece a su tienda"
        };
      }
      const extraKeys = Object.keys(body || {}).filter(
        (k) =>
          body[k] !== undefined &&
          k !== "stock"

      );



      if (extraKeys.length > 0) {
        return {
          allowed: false,
          message: "El empleado solo puede actualizar el stock"
        };
      }
      return { allowed: true, fields: "stock" };
    }
    return { allowed: false, message: "Sin permiso" };

  }



  if (operation === "DELETE") {
    if (!product) {



      return { allowed: false, message: "Producto no encontrado" };
    }



    if (isAdmin(rol)) {
      return { allowed: true };
    }



    if (isGerente(rol)) {



      if (tiendaNumerica(product.tienda_id) !== tid) {


        return {
          allowed: false,
          message: "No puede eliminar productos de otra tienda"

        };



      }





      if (boolPremium(product.es_premium)) {
        return {
          allowed: false,
          message: "No puede eliminar productos premium"
        };

      }



      return { allowed: true };
    }





    if (isEmpleado(rol)) {
      return {
        allowed: false,
        message: "Empleados no pueden eliminar productos"
      };
    }



    if (isAuditor(rol)) {
      return {
        allowed: false,
        message: "El auditor no puede eliminar productos"
      };
    }
    return { allowed: false, message: "Sin permiso" };
  }



  return { allowed: false, message: "Operación no soportada" };
};
