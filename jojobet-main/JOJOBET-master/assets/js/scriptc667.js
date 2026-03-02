$(document).ready(function() {
  $("#NotificationAreaElement").on("click", function() {
    $(this).remove();
    $("body").removeClass("NotificationActive");
  });
  $('.CategoriesItem a').on('click', function(){
    $(this).closest('.GameCategories').find('.CategoriesItem>a').removeClass('IsActive');
    $(this).addClass('IsActive');
  });
  $(".PasswordToggleIcon").on("click", function(){
    const input = $(this).parent().find("input");
    const type = input.attr("type");
    input.attr("type", type === "password" ? "text" : "password");
  });
  $(".ToggleUserMenu").on("click", function(){
    $(this).parent().toggleClass("IsActive");
    $(this).parent().find("DropDownBackground").toggleClass("IsActive");
  });
  $(".ToggleMainMenu").on("click", function(){
    $(this).parent().toggleClass("IsActive");
    $(this).parent().find("DropDownBackground").toggleClass("IsActive");
  });
});
function openmodal(value){
  $('.ModalWindow#'+value).removeClass('Hidden');
}
function closemodal(){
  $('.ModalWindow').addClass('Hidden');
}
function loginorpay(){
  if(logged){
    window.location.href = '/deposit';
  }else{
    openmodal('signin-modal');
  }
}
function loginoralert(){
  if (logged) {
    Swal.fire(
      "Yetersiz Bakiye",
      "Lüften bakiyenizi yükselttikten sonra tekrar deneyin",
      "warning"
    ).then(res => loginorpay());
  } else {
    Swal.fire("", "Lüften hesabınıza giriş yapınız", "warning").then(res => loginorpay());
  }
}
